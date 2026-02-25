// --- CONFIGURACIÓN ESTÁTICA SUPABASE ---
const SB_URL = 'https://yfhzogdtiubkbzrxbugu.supabase.co'; 
const SB_KEY = 'sb_publishable_4s7OZ9kj2QvNUOJDGkaPyw_vn9BWIeR'; 
// ---------------------------------------

let sb = null;
let products = [];
let categories = [];
let cart = [];
let transactions = [];
let currentView = 'checkout';
let selectedCategory = 'all';
let searchQuery = '';

const RAINBOW_COLORS = ['#FF6B6B', '#FF8E53', '#FFD93D', '#6BCB77', '#4D96FF', '#917FB3', '#F273E1', '#3DB2FF'];

function getRandomColor() {
  return RAINBOW_COLORS[Math.floor(Math.random() * RAINBOW_COLORS.length)];
}

// --- Initialization ---

document.addEventListener("DOMContentLoaded", () => {
  if (SB_URL && SB_KEY) {
    initSupabase(SB_URL, SB_KEY);
  } else {
    showToast("Por favor, configura SB_URL y SB_KEY en script.js", "error");
  }
  setupEventListeners();
});

function initSupabase(url, key) {
  try {
    sb = supabase.createClient(url, key);
    fetchData();
  } catch (e) {
    showToast("Error inicializando Supabase: " + e.message, "error");
  }
}

async function fetchData() {
  showLoader(true);
  try {
    const { data: catData } = await sb.from("categorias").select("*").order("orden");
    const { data: prodData } = await sb.from("productos").select("*").order("nombre");
    const { data: transData } = await sb.from("ventas").select("*, venta_items(*)").order("creado_en", { ascending: false });

    categories = catData || [];
    products = prodData || [];
    transactions = transData || [];

    render();
  } catch (e) {
    console.error("Error cargando datos:", e);
    showToast("Error al cargar datos del servidor", "error");
  } finally {
    showLoader(false);
  }
}

// --- Notification System (Toasts) ---

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  
  container.appendChild(toast);

  // Auto remove after 3s
  setTimeout(() => {
    toast.style.animation = 'fadeOut 0.5s ease forwards';
    setTimeout(() => toast.remove(), 500);
  }, 3000);
}

// --- Verification Logic ---

async function verifyDatabaseAction(promise, successMsg) {
  showLoader(true);
  try {
    const result = await promise;
    if (result.error) throw result.error;
    await fetchData();
    if (successMsg) showToast(successMsg, "success");
    return { success: true, data: result.data };
  } catch (e) {
    showToast("Error: " + (e.message || e), "error");
    return { success: false, error: e };
  } finally {
    showLoader(false);
  }
}

// --- Cart Logic ---

function addToCart(productId) {
  const product = products.find(p => p.id === productId);
  if (!product || product.stock <= 0) return;

  const existing = cart.find(item => item.id === productId);
  if (existing) {
    if (existing.quantity < product.stock) existing.quantity++;
  } else {
    cart.push({ ...product, quantity: 1 });
  }
  render();
}

function removeFromCart(productId) {
  cart = cart.filter(i => i.id !== productId);
  render();
}

async function processCheckout(method) {
  if (cart.length === 0) return;
  const total = cart.reduce((sum, i) => sum + (i.precio * i.quantity), 0);

  const { success: saleOk, data: sale } = await verifyDatabaseAction(
    sb.from("ventas").insert([{ total, metodo_pago: method }]).select().single(),
    "Venta registrada con éxito"
  );
  if (!saleOk) return;

  const items = cart.map(i => ({
    venta_id: sale.id,
    producto_id: i.id,
    cantidad: i.quantity,
    precio_unitario: i.precio
  }));

  const { success: itemsOk } = await verifyDatabaseAction(
    sb.from("venta_items").insert(items)
  );
  if (!itemsOk) return;

  // Stock update
  for (const i of cart) {
    const p = products.find(prod => prod.id === i.id);
    await verifyDatabaseAction(
      sb.from("productos").update({ stock: p.stock - i.quantity }).eq("id", i.id)
    );
  }

  cart = [];
  render();
}

// --- Advanced Management Features ---

function showSection(id) {
    hideSections();
    document.getElementById(`${id}-section`).classList.remove('hidden');
    
    // Fill selects if needed
    if (id === 'new-product') {
        const catSelect = document.getElementById('np-category');
        catSelect.innerHTML = categories.map(c => `<option value="${c.id}">${c.nombre}</option>`).join('');
    } else if (id === 'consumption') {
        const prodSelect = document.getElementById('cons-product');
        prodSelect.innerHTML = products.map(p => `<option value="${p.id}">${p.nombre} (Stock: ${p.stock})</option>`).join('');
    }
}

function hideSections() {
    document.getElementById('new-product-section').classList.add('hidden');
    document.getElementById('consumption-section').classList.add('hidden');
}

async function createNewProduct() {
    const name = document.getElementById('np-name').value;
    const catId = document.getElementById('np-category').value;
    const price = parseFloat(document.getElementById('np-price').value);
    const cost = parseFloat(document.getElementById('np-cost').value);
    const stock = parseInt(document.getElementById('np-stock').value);

    if (!name || isNaN(price)) {
        showToast("Nombre y precio son obligatorios", "error");
        return;
    }

    const { success } = await verifyDatabaseAction(
        sb.from('productos').insert([{
            nombre: name,
            categoria_id: catId,
            precio: price,
            costo: cost || 0,
            stock: stock || 0,
            color_hex: getRandomColor()
        }]),
        "Producto creado correctamente"
    );

    if (success) {
        hideSections();
        // Reset fields
        document.getElementById('np-name').value = '';
        document.getElementById('np-price').value = '';
    }
}

async function withdrawStockOnly() {
    const productId = document.getElementById('cons-product').value;
    const qty = parseInt(document.getElementById('cons-qty').value);
    
    if (isNaN(qty) || qty <= 0) return;

    const product = products.find(p => p.id === productId);
    if (!product) return;

    if (product.stock < qty) {
        showToast("No hay suficiente stock", "error");
        return;
    }

    const { success } = await verifyDatabaseAction(
        sb.from('productos').update({ stock: product.stock - qty }).eq('id', productId),
        `Retirada de stock verificada (${product.nombre})`
    );

    if (success) hideSections();
}

// --- UI Rendering ---

function render() {
  document.getElementById("checkout-view").classList.toggle("hidden", currentView !== "checkout");
  document.getElementById("admin-view").classList.toggle("hidden", currentView !== "management");

  if (currentView === "checkout") renderCheckout();
  else renderAdmin();
}

function renderCheckout() {
  // 1. Categories
  const tabs = document.getElementById("category-tabs");
  tabs.innerHTML = `<button onclick="setCategory('all')" class="btn" style="background: ${selectedCategory === 'all' ? 'var(--accent-color)' : 'rgba(255,255,255,0.05)'}">Todos</button>` + 
    categories.map(c => `
      <button onclick="setCategory('${c.id}')" class="btn" style="background: ${selectedCategory === c.id ? c.color_hex : 'rgba(255,255,255,0.05)'}; border: 1px solid ${c.color_hex}33">${c.nombre}</button>
    `).join("");

  // 2. Products
  const grid = document.getElementById("product-grid");
  const filtered = products.filter(p => {
    const mCat = selectedCategory === "all" || p.categoria_id === selectedCategory;
    const mSrch = p.nombre.toLowerCase().includes(searchQuery.toLowerCase());
    return mCat && mSrch;
  });
  grid.innerHTML = filtered.map(p => `
    <div class="card ${p.stock <= 0 ? 'disabled' : ''}" onclick="addToCart('${p.id}')" style="border-left: 6px solid ${p.color_hex || '#3b82f6'}">
      <div class="card-title">${p.nombre}</div>
      <div class="card-price">${p.precio.toFixed(2)}€</div>
      <div style="font-size: 0.7rem; opacity: 0.5; margin-top: 4px;">Stock: ${p.stock}</div>
    </div>
  `).join("");

  // 3. Cart
  const cartDom = document.getElementById("cart-list");
  cartDom.innerHTML = cart.map(i => `
    <div class="flex justify-between items-center p-3 mb-2" style="background: var(--card-bg); border-radius: 8px;">
      <div>
        <div style="font-weight: 700;">${i.nombre}</div>
        <div style="font-size: 0.8rem; color: var(--success-color);">x${i.quantity} - ${(i.precio * i.quantity).toFixed(2)}€</div>
      </div>
      <button onclick="removeFromCart('${i.id}')" style="background:none; border:none; color:var(--danger-color); cursor:pointer;">×</button>
    </div>
  `).join("");

  const total = cart.reduce((sum, i) => sum + (i.precio * i.quantity), 0);
  document.getElementById("cart-total").textContent = total.toFixed(2) + "€";
  document.getElementById("cart-count").textContent = `${cart.length} productos seleccionados`;
}

function renderAdmin() {
  const totalRevenue = transactions.reduce((s, t) => s + Number(t.total), 0);
  let totalCost = 0;
  const itemStats = {};

  transactions.forEach(t => {
    t.venta_items?.forEach(i => {
      if (!itemStats[i.producto_id]) itemStats[i.producto_id] = { name: '', qty: 0 };
      const p = products.find(prod => prod.id === i.producto_id);
      itemStats[i.producto_id].name = p ? p.nombre : "Producto desc.";
      itemStats[i.producto_id].qty += i.cantidad;
      if (p) totalCost += i.cantidad * (p.costo || 0);
    });
  });

  const popular = Object.values(itemStats).sort((a,b) => b.qty - a.qty).slice(0, 5);
  const profit = totalRevenue - totalCost;

  document.getElementById("metrics-summary").innerHTML = `
    <div class="stat-card"><div class="stat-label">Ventas</div><div class="stat-value">${transactions.length}</div></div>
    <div class="stat-card"><div class="stat-label">Ingresos</div><div class="stat-value" style="color:var(--success-color)">${totalRevenue.toFixed(2)}€</div></div>
    <div class="stat-card"><div class="stat-label">Costos</div><div class="stat-value" style="color:var(--danger-color)">${totalCost.toFixed(2)}€</div></div>
    <div class="stat-card"><div class="stat-label">Beneficio</div><div class="stat-value" style="color:var(--accent-color)">${profit.toFixed(2)}€</div></div>
  `;

  document.getElementById("trans-history").innerHTML = transactions.slice(0, 10).map(t => `
    <tr>
      <td>${new Date(t.creado_en).toLocaleString()}</td>
      <td><span style="background:var(--success-color); color:white; padding:2px 6px; border-radius:4px; font-size:0.6rem;">COMPLETO</span></td>
      <td style="font-weight:700;">${Number(t.total).toFixed(2)}€</td>
    </tr>
  `).join("");
  document.getElementById("trans-count").textContent = `${transactions.length} en total`;

  document.getElementById("popular-list").innerHTML = popular.map(item => `
    <tr><td>${item.name}</td><td><b>${item.qty}</b> uds</td></tr>
  `).join("");

  document.getElementById("inventory-list").innerHTML = products.map(p => `
    <tr>
      <td>${p.nombre}</td>
      <td>${p.precio.toFixed(2)}€</td>
      <td><input type="number" step="0.01" value="${(p.costo || 0).toFixed(2)}" onchange="updateProductField('${p.id}', 'costo', this.value)" style="width:60px; background:transparent; border:1px solid #333; color:white; border-radius:4px; padding:2px 4px;"></td>
      <td><input type="number" value="${p.stock}" onchange="updateProductField('${p.id}', 'stock', this.value)" style="width:60px; background:transparent; border:1px solid #333; color:white; border-radius:4px; padding:2px 4px;"></td>
    </tr>
  `).join("");
}

// --- Helpers ---

function setCategory(id) { selectedCategory = id; renderCheckout(); }

async function updateProductField(id, field, value) {
  const patch = {};
  patch[field] = parseFloat(value);
  await verifyDatabaseAction(
    sb.from("productos").update(patch).eq("id", id),
    "Inventario actualizado"
  );
}

function setupEventListeners() {
  document.getElementById("btn-view-checkout").onclick = () => { 
    currentView = 'checkout'; 
    document.getElementById("btn-view-checkout").classList.add("btn-primary");
    document.getElementById("btn-view-admin").classList.remove("btn-primary");
    document.getElementById("btn-view-admin").style.background = "var(--accent-color)";
    render(); 
  };
  document.getElementById("btn-view-admin").onclick = () => { 
    currentView = 'management'; 
    document.getElementById("btn-view-admin").classList.add("btn-primary");
    document.getElementById("btn-view-checkout").classList.remove("btn-primary");
    document.getElementById("btn-view-checkout").style.background = "rgba(255,255,255,0.05)";
    render(); 
  };
  document.getElementById("search-input").oninput = (e) => {
    searchQuery = e.target.value;
    renderCheckout();
  };
}

function showLoader(show) { document.getElementById("loader").style.display = show ? "flex" : "none"; }
