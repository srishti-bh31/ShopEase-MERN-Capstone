import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Search, ShoppingBag, Heart, User, LogOut, Menu, X, Star, Package, ShieldCheck, Plus, Minus, Trash2, ArrowRight, Sparkles } from "lucide-react";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api" });
api.interceptors.request.use(config => { const token = localStorage.getItem("shop_token"); if (token) config.headers.Authorization = `Bearer ${token}`; return config; });
const money = n => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const fallback = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700";

export default function App() {
  const [user,setUser] = useState(() => JSON.parse(localStorage.getItem("shop_user") || "null"));
  const [products,setProducts] = useState([]);
  const [cart,setCart] = useState({items:[]});
  const [wishlist,setWishlist] = useState([]);
  const [orders,setOrders] = useState([]);
  const [view,setView] = useState("home");
  const [search,setSearch] = useState("");
  const [category,setCategory] = useState("All");
  const [notice,setNotice] = useState("");
  const [authMode,setAuthMode] = useState("login");
  const [auth,setAuth] = useState({name:"",email:"",password:""});
  const [selected,setSelected] = useState(null);
  const [address,setAddress] = useState("");
  const [coupon,setCoupon] = useState("");
  const [applied,setApplied] = useState("");
  const [mobileOpen,setMobileOpen] = useState(false);
  const [adminOrders,setAdminOrders] = useState([]);
  const [productForm,setProductForm] = useState({name:"",description:"",category:"Electronics",price:"",stock:"",image:""});
  const [editing,setEditing] = useState(null);

  const toast = msg => { setNotice(msg); setTimeout(() => setNotice(""), 2600); };
  const loadProducts = async () => { try { const {data}=await api.get("/products",{params:{search,category}}); setProducts(data); } catch(e){ toast(e.response?.data?.message || "Could not load products"); } };
  const loadPrivate = async () => {
    if (!user) return;
    try { const [c,w,o]=await Promise.all([api.get("/cart"),api.get("/wishlist"),api.get("/orders/my")]); setCart(c.data); setWishlist(w.data); setOrders(o.data); } catch { }
  };
  useEffect(()=>{ loadProducts(); },[search,category]);
  useEffect(()=>{ loadPrivate(); },[user]);
  const count = cart.items?.reduce((n,i)=>n+i.quantity,0) || 0;
  const subtotal = cart.items?.reduce((n,i)=>n+(i.product?.price||0)*i.quantity,0) || 0;
  const categories = ["All","Electronics","Fashion","Accessories","Home"];
  const logout = () => { localStorage.removeItem("shop_token"); localStorage.removeItem("shop_user"); setUser(null); setCart({items:[]}); setWishlist([]); setView("home"); toast("You have logged out"); };
  const authenticate = async e => {
    e.preventDefault();
    try {
      const {data}=await api.post(`/auth/${authMode}`,auth);
      localStorage.setItem("shop_token",data.token); localStorage.setItem("shop_user",JSON.stringify(data.user)); setUser(data.user); setAuth({name:"",email:"",password:""}); setView("home"); toast(`Welcome ${data.user.name}!`);
    } catch(err){ toast(err.response?.data?.message || "Authentication failed"); }
  };
  const addCart = async id => { if(!user) return setView("auth"); try { const {data}=await api.post("/cart",{productId:id,quantity:1}); setCart(data); toast("Added to cart"); } catch(e){toast(e.response?.data?.message||"Could not add item");} };
  const toggleWish = async id => { if(!user) return setView("auth"); try { if(wishlist.some(p=>p._id===id)){await api.delete(`/wishlist/${id}`);setWishlist(wishlist.filter(p=>p._id!==id));toast("Removed from wishlist");}else{await api.post(`/wishlist/${id}`);setWishlist([...wishlist,products.find(p=>p._id===id)].filter(Boolean));toast("Saved to wishlist");} }catch(e){toast(e.response?.data?.message||"Wishlist update failed");} };
  const updateQty = async (id,quantity) => { try { const {data}=await api.patch(`/cart/${id}`,{quantity}); setCart(data); } catch(e){toast(e.response?.data?.message||"Quantity update failed");} };
  const removeCart = async id => { try { const {data}=await api.delete(`/cart/${id}`); setCart(data); toast("Item removed"); }catch{toast("Could not remove item");} };
  const checkout = async e => { e.preventDefault(); try { await api.post("/orders",{address,coupon:applied}); setAddress("");setApplied("");setCoupon("");await loadPrivate();setView("orders");toast("Order placed successfully"); }catch(e){toast(e.response?.data?.message||"Order failed");} };
  const applyCoupon = async () => { try { const {data}=await api.post("/coupons/validate",{code:coupon});setApplied(data.code);toast(`${data.discountPercent}% discount applied`); }catch(e){toast(e.response?.data?.message||"Invalid coupon");} };
  const loadAdmin = async () => { try { const {data}=await api.get("/orders");setAdminOrders(data); }catch(e){toast(e.response?.data?.message||"Admin access required");} };
  const saveProduct = async e => { e.preventDefault(); try { if(editing) await api.put(`/products/${editing}`,productForm); else await api.post("/products",productForm); setProductForm({name:"",description:"",category:"Electronics",price:"",stock:"",image:""});setEditing(null);await loadProducts();toast("Product saved"); }catch(e){toast(e.response?.data?.message||"Could not save product");} };
  const deleteProduct = async id => { if(!confirm("Delete this product?"))return; try{await api.delete(`/products/${id}`);loadProducts();toast("Product deleted");}catch(e){toast(e.response?.data?.message||"Delete failed");} };
  const changeStatus = async (id,status) => { try{await api.patch(`/orders/${id}/status`,{status});loadAdmin();toast("Order status updated");}catch(e){toast(e.response?.data?.message||"Update failed");} };

  const ProductCard = ({p}) => <article className="product-card">
    <div className="product-image" onClick={()=>{setSelected(p);setView("detail");}}><img src={p.image||fallback} onError={e=>e.currentTarget.src=fallback}/><span className="tag">{p.category}</span><button className={`wish ${wishlist.some(w=>w._id===p._id)?"active":""}`} onClick={e=>{e.stopPropagation();toggleWish(p._id)}}><Heart size={18} fill={wishlist.some(w=>w._id===p._id)?"currentColor":"none"}/></button></div>
    <div className="product-info"><div className="muted tiny">{p.stock>0?`${p.stock} in stock`:"Out of stock"}</div><h3 onClick={()=>{setSelected(p);setView("detail")}}>{p.name}</h3><div className="product-bottom"><strong>{money(p.price)}</strong><button className="add-btn" disabled={!p.stock} onClick={()=>addCart(p._id)}><Plus size={16}/> Add</button></div></div>
  </article>;

  return <div className="app-shell">
    <div className="announcement"><Sparkles size={14}/> Fresh finds, fair prices. Use <b>WELCOME10</b> for 10% off your first order.</div>
    <header className="header"><div className="nav-wrap">
      <button className="brand" onClick={()=>setView("home")}><span className="brand-mark">S</span> shop<span>ease.</span></button>
      <div className="searchbox"><Search size={18}/><input placeholder="Search products..." value={search} onChange={e=>setSearch(e.target.value)}/><kbd>⌕</kbd></div>
      <nav className={mobileOpen?"nav-links open":"nav-links"}>
        <button onClick={()=>{setView("home");setMobileOpen(false)}}>Shop</button>
        {user && <button onClick={()=>{setView("orders");setMobileOpen(false)}}>My orders</button>}
        {user?.role==="admin" && <button onClick={()=>{setView("admin");loadAdmin();setMobileOpen(false)}}>Admin</button>}
      </nav>
      <div className="nav-actions">
        <button className="icon-btn" title="Wishlist" onClick={()=>setView("wishlist")}><Heart size={20}/><i>{wishlist.length}</i></button>
        <button className="icon-btn" title="Cart" onClick={()=>setView("cart")}><ShoppingBag size={20}/><i>{count}</i></button>
        {user?<button className="account-btn" onClick={logout}><LogOut size={17}/><span>Logout</span></button>:<button className="account-btn" onClick={()=>setView("auth")}><User size={17}/><span>Sign in</span></button>}
        <button className="mobile-menu" onClick={()=>setMobileOpen(!mobileOpen)}>{mobileOpen?<X/>:<Menu/>}</button>
      </div>
    </div></header>

    <main>
      {view==="home" && <>
        <section className="hero"><div className="hero-copy"><span className="eyebrow">THE EVERYDAY EDIT</span><h1>Good things.<br/><em>Better prices.</em></h1><p>Discover thoughtful picks for your everyday life. A little something for every you.</p><button className="primary-btn" onClick={()=>document.getElementById("catalog").scrollIntoView({behavior:"smooth"})}>Explore collection <ArrowRight size={17}/></button><div className="hero-foot"><span><ShieldCheck size={16}/> Secure checkout</span><span><Package size={16}/> Easy order tracking</span></div></div><div className="hero-art"><div className="hero-orb orb-one"></div><div className="hero-orb orb-two"></div><div className="hero-note"><span>CURATED FOR YOU</span><b>Little upgrades,<br/>big joy.</b><span>SHOP THE EDIT ↗</span></div><div className="hero-sticker">NEW<br/>SEASON</div></div></section>
        <section className="benefits"><div><span>01</span><b>Curated essentials</b><small>Useful finds, picked with care</small></div><div><span>02</span><b>Easy shopping</b><small>A smooth, simple experience</small></div><div><span>03</span><b>Order updates</b><small>Keep track of every purchase</small></div></section>
        <section className="catalog" id="catalog"><div className="section-heading"><div><span className="eyebrow">THE COLLECTION</span><h2>Find your next favourite.</h2></div><span className="muted">{products.length} products</span></div><div className="categories">{categories.map(c=><button className={category===c?"selected":""} onClick={()=>setCategory(c)} key={c}>{c}</button>)}</div>
          <div className="product-grid">{products.map(p=><ProductCard p={p} key={p._id}/>)}</div>{!products.length&&<div className="empty">No products found. Try another search.</div>}
        </section>
      </>}
      {view==="auth" && <section className="auth-panel"><div className="auth-art"><span className="eyebrow">WELCOME TO SHOPEASE</span><h2>Your next<br/><em>favourite find</em><br/>is waiting.</h2><p>Sign in to save your wishlist, manage your cart and track orders.</p></div><form className="auth-form" onSubmit={authenticate}><span className="eyebrow">{authMode==="login"?"GOOD TO SEE YOU":"JOIN THE COMMUNITY"}</span><h2>{authMode==="login"?"Welcome back":"Create account"}</h2><p className="muted">Enter your details to continue.</p>{authMode==="register"&&<label>Full name<input required value={auth.name} onChange={e=>setAuth({...auth,name:e.target.value})}/></label>}<label>Email address<input type="email" required value={auth.email} onChange={e=>setAuth({...auth,email:e.target.value})}/></label><label>Password<input type="password" minLength="8" required value={auth.password} onChange={e=>setAuth({...auth,password:e.target.value})}/></label><button className="primary-btn full">{authMode==="login"?"Sign in":"Create account"} <ArrowRight size={17}/></button><p className="switch-auth">{authMode==="login"?"New here?":"Already have an account?"} <button type="button" onClick={()=>setAuthMode(authMode==="login"?"register":"login")}>{authMode==="login"?"Create an account":"Sign in"}</button></p></form></section>}
      {view==="detail"&&selected&&<section className="detail-layout"><button className="back-link" onClick={()=>setView("home")}>← Back to shop</button><div className="detail-grid"><img src={selected.image||fallback} onError={e=>e.currentTarget.src=fallback}/><div><span className="eyebrow">{selected.category}</span><h1>{selected.name}</h1><div className="detail-price">{money(selected.price)}</div><p>{selected.description}</p><p className="muted">{selected.stock} available</p><button className="primary-btn" disabled={!selected.stock} onClick={()=>addCart(selected._id)}>Add to cart <ShoppingBag size={17}/></button><div className="review-box"><h3>Customer reviews</h3><ReviewForm product={selected} toast={toast}/></div></div></div></section>}
      {view==="cart"&&<section className="page-section"><div className="section-heading"><div><span className="eyebrow">YOUR BAG</span><h2>Shopping cart</h2></div></div>{!user?<p>Please <button className="text-btn" onClick={()=>setView("auth")}>sign in</button> to view your cart.</p>:!cart.items?.length?<div className="empty">Your cart is waiting for something lovely. <button className="text-btn" onClick={()=>setView("home")}>Continue shopping</button></div>:<div className="checkout-grid"><div className="cart-list">{cart.items.map(i=><div className="cart-row" key={i.product?._id}><img src={i.product?.image||fallback}/><div className="cart-desc"><b>{i.product?.name}</b><span>{money(i.product?.price)}</span><div className="qty"><button onClick={()=>updateQty(i.product._id,Math.max(1,i.quantity-1))}><Minus size={14}/></button>{i.quantity}<button onClick={()=>updateQty(i.product._id,i.quantity+1)}><Plus size={14}/></button></div></div><button className="remove-btn" onClick={()=>removeCart(i.product._id)}><Trash2 size={17}/></button></div>)}</div><form className="summary-card" onSubmit={checkout}><h3>Order summary</h3><div className="summary-line"><span>Subtotal</span><b>{money(subtotal)}</b></div><div className="summary-line"><span>Delivery</span><b>Free</b></div><label>Coupon code<div className="coupon-row"><input value={coupon} onChange={e=>setCoupon(e.target.value)} placeholder="WELCOME10"/><button type="button" onClick={applyCoupon}>Apply</button></div></label>{applied&&<p className="success-text">{applied} applied</p>}<label>Delivery address<textarea required rows="3" value={address} onChange={e=>setAddress(e.target.value)} placeholder="House no., street, city, PIN code"/></label><div className="summary-line total"><span>Total</span><b>{money(subtotal)}</b></div><small className="muted">Payment method: Cash on Delivery</small><button className="primary-btn full">Place order <ArrowRight size={17}/></button></form></div>}</section>}
      {view==="wishlist"&&<section className="page-section"><div className="section-heading"><div><span className="eyebrow">SAVED FOR LATER</span><h2>Your wishlist</h2></div></div>{!user?<p>Sign in to view your wishlist.</p>:<div className="product-grid">{wishlist.map(p=><ProductCard p={p} key={p._id}/>)}</div>}</section>}
      {view==="orders"&&<section className="page-section"><div className="section-heading"><div><span className="eyebrow">PURCHASE HISTORY</span><h2>Your orders</h2></div></div>{!user?<p>Please sign in to view orders.</p>:orders.length===0?<div className="empty">No orders yet. Your next favourite find is waiting.</div>:<div className="order-list">{orders.map(o=><div className="order-card" key={o._id}><div className="order-head"><b>Order #{o._id.slice(-7).toUpperCase()}</b><span className="status">{o.status}</span></div><p className="muted">{new Date(o.createdAt).toLocaleString("en-IN")}</p>{o.items.map((i,n)=><p key={n}>{i.name} × {i.quantity} <b>{money(i.price*i.quantity)}</b></p>)}<div className="order-total">Total: {money(o.total)}</div><small className="muted">Deliver to: {o.address}</small></div>)}</div>}</section>}
      {view==="admin"&&user?.role==="admin"&&<section className="page-section"><div className="section-heading"><div><span className="eyebrow">STORE CONTROL</span><h2>Admin dashboard</h2></div></div><div className="admin-grid"><form className="summary-card" onSubmit={saveProduct}><h3>{editing?"Edit product":"Add a product"}</h3>{["name","description","category","price","stock","image"].map(k=><label key={k}>{k[0].toUpperCase()+k.slice(1)}{k==="description"?<textarea required value={productForm[k]} onChange={e=>setProductForm({...productForm,[k]:e.target.value})}/>:<input required={["name","category","price","stock"].includes(k)} type={["price","stock"].includes(k)?"number":"text"} value={productForm[k]} onChange={e=>setProductForm({...productForm,[k]:e.target.value})}/>}</label>)}<button className="primary-btn full">{editing?"Update product":"Add product"}</button></form><div><h3>Products ({products.length})</h3>{products.map(p=><div className="admin-row" key={p._id}><span>{p.name} · {money(p.price)}</span><button onClick={()=>{setEditing(p._id);setProductForm({...p});window.scrollTo({top:0,behavior:"smooth"})}}>Edit</button><button onClick={()=>deleteProduct(p._id)}>Delete</button></div>)}</div></div><h3 className="admin-subtitle">Manage orders</h3>{adminOrders.map(o=><div className="admin-row" key={o._id}><span>#{o._id.slice(-7)} · {o.user?.name} · {money(o.total)}</span><select value={o.status} onChange={e=>changeStatus(o._id,e.target.value)}>{["Placed","Processing","Shipped","Delivered","Cancelled"].map(s=><option key={s}>{s}</option>)}</select></div>)}</section>}
    </main>
    <footer><div className="footer-brand">shop<span>ease.</span></div><p>Everyday essentials, thoughtfully found.</p><small>© 2026 ShopEase · Full Stack Development Capstone Project</small></footer>
    {notice&&<div className="toast">{notice}</div>}
  </div>;
}

function ReviewForm({product,toast}) {
 const [rating,setRating]=useState(5),[comment,setComment]=useState("");
 const submit=async e=>{e.preventDefault();try{await api.post(`/products/${product._id}/reviews`,{rating,comment});setComment("");toast("Review submitted");}catch(err){toast(err.response?.data?.message||"Please sign in to review");}};
 return <form onSubmit={submit}><label>Rating<select value={rating} onChange={e=>setRating(Number(e.target.value))}>{[5,4,3,2,1].map(n=><option value={n} key={n}>{n} stars</option>)}</select></label><label>Your review<textarea required value={comment} onChange={e=>setComment(e.target.value)} placeholder="Share your experience..."/></label><button className="outline-btn">Submit review <Star size={14}/></button></form>;
}
