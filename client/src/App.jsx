import React, { Suspense, lazy, useEffect, useMemo, useState } from "react";
import "./obsidian.css";
import "./clean-portal.css";
import "./orchid-portal.css";
import { io } from "socket.io-client";
import QRCode from "qrcode";
import {
  LayoutDashboard,
  ClipboardList,
  UtensilsCrossed,
  ReceiptText,
  Grid2X2,
  Settings,
  Search,
  Plus,
  Minus,
  ArrowRight,
  Clock3,
  ChefHat,
  Check,
  Printer,
  Download,
  LogOut,
  Menu as MenuIcon,
  X,
  Leaf,
  Flame,
  ChevronDown,
  MoreHorizontal,
  Bell,
  Users,
  IndianRupee,
  TrendingUp,
  ChevronRight,
  PackageCheck,
  RefreshCw,
  ScanLine,
  Tags,
  BarChart3,
} from "lucide-react";
const PortalAtmosphere = lazy(() => import("./PortalAtmosphere.jsx"));
const IMG = [
  "photo-1599487488170-d11ec9c172f0",
  "photo-1565557623262-b51c2513a641",
  "photo-1631452180519-c014fe946bc7",
  "photo-1567188040759-fb8a883dc6d8",
  "photo-1603894584373-5ac82b2ae398",
  "photo-1589302168068-964664d93dc0",
  "photo-1601050690597-df0568f70950",
  "photo-1565299624946-b28f40a0ae38",
];
const STAFF_PAGE_ROUTES = {
  overview: "/staff",
  orders: "/staff/orders",
  menu: "/staff/menu",
  categories: "/staff/categories",
  reports: "/staff/reports",
  billing: "/staff/billing",
  tables: "/staff/tables",
  staff: "/staff/access",
  settings: "/staff/settings",
};
const STAFF_ROUTE_PAGES = Object.fromEntries(
  Object.entries(STAFF_PAGE_ROUTES).map(([page, path]) => [path, page]),
);
const pageFromLocation = () => {
  if (new URLSearchParams(location.search).has("table")) return "customer";
  if (location.pathname === "/kitchen") return "orders";
  return STAFF_ROUTE_PAGES[location.pathname] || "overview";
};
const COUNTRY_CURRENCIES = [
  { code: "INR", label: "India · Indian rupee", countryCode: "IN" },
  { code: "USD", label: "United States · US dollar", countryCode: "US" },
  { code: "EUR", label: "Eurozone · euro", countryCode: "FR" },
  { code: "GBP", label: "United Kingdom · pound sterling", countryCode: "GB" },
  { code: "AED", label: "United Arab Emirates · dirham", countryCode: "AE" },
  { code: "SGD", label: "Singapore · Singapore dollar", countryCode: "SG" },
  { code: "AUD", label: "Australia · Australian dollar", countryCode: "AU" },
  { code: "CAD", label: "Canada · Canadian dollar", countryCode: "CA" },
  { code: "JPY", label: "Japan · yen", countryCode: "JP" },
  { code: "CNY", label: "China · yuan", countryCode: "CN" },
  { code: "SAR", label: "Saudi Arabia · riyal", countryCode: "SA" },
  { code: "CHF", label: "Switzerland · Swiss franc", countryCode: "CH" },
  { code: "NZD", label: "New Zealand · dollar", countryCode: "NZ" },
  { code: "ZAR", label: "South Africa · rand", countryCode: "ZA" },
  { code: "THB", label: "Thailand · baht", countryCode: "TH" },
  { code: "MYR", label: "Malaysia · ringgit", countryCode: "MY" },
  { code: "IDR", label: "Indonesia · rupiah", countryCode: "ID" },
  { code: "PHP", label: "Philippines · peso", countryCode: "PH" },
  { code: "KRW", label: "South Korea · won", countryCode: "KR" },
  { code: "BRL", label: "Brazil · real", countryCode: "BR" },
  { code: "MXN", label: "Mexico · peso", countryCode: "MX" },
  { code: "TRY", label: "Türkiye · lira", countryCode: "TR" },
  { code: "QAR", label: "Qatar · riyal", countryCode: "QA" },
  { code: "KWD", label: "Kuwait · dinar", countryCode: "KW" },
];
const minorDigits = (currency) =>
  new Intl.NumberFormat("en", {
    style: "currency",
    currency: currency || "INR",
  }).resolvedOptions().maximumFractionDigits;
const money = (
  minorAmount,
  currency = typeof localStorage === "undefined"
    ? "INR"
    : localStorage.getItem("saffronCurrency") || "INR",
) => {
  const code = COUNTRY_CURRENCIES.some((item) => item.code === currency)
    ? currency
    : "INR";
  const exponent = minorDigits(code);
  const wholeUnits =
    typeof localStorage !== "undefined" &&
    ["whole", "rupees"].includes(localStorage.getItem("saffronPriceFormat"));
  const digits = wholeUnits ? 0 : exponent;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: code,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Number(minorAmount || 0) / 10 ** exponent);
};
const sample = [
  {
    _id: "1",
    name: "Smoky Paneer Tikka",
    category: "Starters",
    description: "Charred cottage cheese, mint chutney, pickled onion",
    price: 36500,
    veg: true,
    available: true,
    image: 0,
    popular: true,
  },
  {
    _id: "2",
    name: "Butter Chicken",
    category: "Mains",
    description: "Tandoor chicken in a slow-simmered tomato gravy",
    price: 42500,
    veg: false,
    available: true,
    image: 1,
    popular: true,
  },
  {
    _id: "3",
    name: "Saffron Dum Biryani",
    category: "Mains",
    description: "Fragrant basmati, crisp onions, house raita",
    price: 38500,
    veg: true,
    available: true,
    image: 5,
    popular: true,
  },
  {
    _id: "4",
    name: "Dal Makhani",
    category: "Mains",
    description: "Black lentils, finished overnight with cultured butter",
    price: 32500,
    veg: true,
    available: true,
    image: 2,
    popular: false,
  },
  {
    _id: "5",
    name: "Garlic Naan",
    category: "Breads",
    description: "Tandoor-baked, brushed with garlic butter",
    price: 9500,
    veg: true,
    available: true,
    image: 6,
    popular: false,
  },
  {
    _id: "6",
    name: "Masala Chai",
    category: "Beverages",
    description: "House-blended tea, warming spices, steamed milk",
    price: 8500,
    veg: true,
    available: true,
    image: 4,
    popular: false,
  },
  {
    _id: "7",
    name: "Gulab Jamun",
    category: "Desserts",
    description: "Warm khoya dumplings, rose syrup, pistachio",
    price: 12500,
    veg: true,
    available: true,
    image: 7,
    popular: false,
  },
  {
    _id: "8",
    name: "Crispy Corn Chaat",
    category: "Starters",
    description: "Sweet corn, lime, coriander and chaat masala",
    price: 19500,
    veg: true,
    available: true,
    image: 3,
    popular: false,
  },
];
const initialOrders = [
  {
    _id: "a",
    orderId: "ST-1048",
    table: "T04",
    items: [
      { name: "Butter Chicken", qty: 2, price: 42500 },
      { name: "Garlic Naan", qty: 3, price: 9500 },
    ],
    total: 103500,
    status: "New",
    createdAt: new Date(Date.now() - 4 * 60000).toISOString(),
    notes: "Medium spice",
  },
  {
    _id: "b",
    orderId: "ST-1047",
    table: "T02",
    items: [
      { name: "Saffron Dum Biryani", qty: 1, price: 38500 },
      { name: "Masala Chai", qty: 2, price: 8500 },
    ],
    total: 55500,
    status: "Preparing",
    createdAt: new Date(Date.now() - 12 * 60000).toISOString(),
    notes: "",
  },
  {
    _id: "c",
    orderId: "ST-1046",
    table: "T07",
    items: [
      { name: "Smoky Paneer Tikka", qty: 1, price: 36500 },
      { name: "Dal Makhani", qty: 1, price: 32500 },
    ],
    total: 69000,
    status: "Ready",
    createdAt: new Date(Date.now() - 19 * 60000).toISOString(),
    notes: "",
  },
  {
    _id: "d",
    orderId: "ST-1045",
    table: "T01",
    items: [{ name: "Butter Chicken", qty: 1, price: 42500 }],
    total: 42500,
    status: "Served",
    createdAt: new Date(Date.now() - 36 * 60000).toISOString(),
    notes: "",
  },
];
const img = (i) =>
  `https://images.unsplash.com/${IMG[i % IMG.length]}?auto=format&fit=crop&w=680&q=85`;
export default function App() {
  const qrToken = new URLSearchParams(location.search).get("qr") || "";
  const [diningSession] = useState(() => {
    let id = sessionStorage.getItem("diningSession");
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem("diningSession", id);
    }
    return id;
  });
  const [page, setPage] = useState(() =>
      sessionStorage.getItem("saffronToken") ||
      new URLSearchParams(location.search).has("table")
        ? pageFromLocation()
        : "login",
    ),
    [menu, setMenu] = useState(sample),
    [categoryList, setCategoryList] = useState([]),
    [tableList, setTableList] = useState(
      Array.from({ length: 8 }, (_, i) => ({
        number: `T${String(i + 1).padStart(2, "0")}`,
      })),
    ),
    [gstRate, setGstRate] = useState(5),
    [branchKey, setBranchKey] = useState(
      () => localStorage.getItem("saffronBranch") || "blr",
    ),
    [branches, setBranches] = useState([]),
    [staffUsers, setStaffUsers] = useState([]),
    [staffLoading, setStaffLoading] = useState(false),
    [staffError, setStaffError] = useState(""),
    [staffRetry, setStaffRetry] = useState(0),
    [staffActionId, setStaffActionId] = useState(""),
    [branchCurrency, setBranchCurrency] = useState(
      () => localStorage.getItem("saffronCurrency") || "INR",
    ),
    [exchangeRate, setExchangeRate] = useState(1),
    [exchangeRateDate, setExchangeRateDate] = useState(""),
    [priceFormat, setPriceFormat] = useState(() =>
      ["whole", "rupees"].includes(localStorage.getItem("saffronPriceFormat"))
        ? "rupees"
        : "paise",
    ),
    [orders, setOrders] = useState(initialOrders),
    [cart, setCart] = useState({}),
    [cat, setCat] = useState("All"),
    [query, setQuery] = useState(""),
    [instructions, setInstructions] = useState(""),
    [table, setTable] = useState(
      new URLSearchParams(location.search).get("table") || "T07",
    ),
    [activeOrder, setActiveOrder] = useState(""),
    [lookup, setLookup] = useState(""),
    [toast, setToast] = useState(""),
    [drawer, setDrawer] = useState(false),
    [category, setCategory] = useState("All"),
    [filter, setFilter] = useState("All"),
    [modal, setModal] = useState(""),
    [selected, setSelected] = useState(null),
    [paid, setPaid] = useState({}),
    [selectedBillOrders, setSelectedBillOrders] = useState([]),
    [method, setMethod] = useState("UPI"),
    [role, setRole] = useState(
      JSON.parse(sessionStorage.getItem("saffronUser") || "null")?.role ||
        "admin",
    ),
    [loading, setLoading] = useState(false);
  useEffect(() => {
    const syncPageFromUrl = () => setPage(pageFromLocation());
    window.addEventListener("popstate", syncPageFromUrl);
    return () => window.removeEventListener("popstate", syncPageFromUrl);
  }, []);
  useEffect(() => {
    const route = STAFF_PAGE_ROUTES[page];
    if (!route || location.pathname === "/kitchen" || location.pathname === route) return;
    history.replaceState({}, "", route);
  }, [page]);
  const staffRequest = (url, options = {}) => {
    const token = sessionStorage.getItem("saffronToken") || "";
    const separator = String(url).includes("?") ? "&" : "?";
    const scopedUrl =
      role === "admin" && String(url).startsWith("/api/")
        ? `${url}${separator}branchKey=${encodeURIComponent(branchKey)}`
        : url;
    return fetch(scopedUrl, {
      ...options,
      headers: { ...(options.headers || {}), Authorization: `Bearer ${token}` },
    });
  };
  useEffect(() => {
    const isCustomer = new URLSearchParams(location.search).has("table");
    const branchParams = `branchKey=${encodeURIComponent(branchKey)}`;
    const publicParams = new URLSearchParams({ table, qr: qrToken }).toString();
    const signedInUser = JSON.parse(
      sessionStorage.getItem("saffronUser") || "null",
    );
    const branchHeaders = {
      Authorization: `Bearer ${sessionStorage.getItem("saffronToken") || ""}`,
    };
    const configQuery = isCustomer ? publicParams : branchParams;
    fetch(`/api/config/public?${configQuery}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        setGstRate(d.gstRate);
        setBranchCurrency(d.currency || "INR");
        setExchangeRate(d.exchangeRate || 1);
        setExchangeRateDate(d.exchangeRateDate || "");
        localStorage.setItem("saffronCurrency", d.currency || "INR");
        if (isCustomer && d.branchKey) setBranchKey(d.branchKey);
      })
      .catch(() => {});
    if (sessionStorage.getItem("saffronToken"))
      staffRequest("/api/branches")
        .then((r) => (r.ok ? r.json() : null))
        .then((list) => {
          if (!Array.isArray(list) || !list.length) return;
          setBranches(list);
          const userBranch =
            signedInUser?.role === "admin"
              ? branchKey
              : list[0]?.key || branchKey;
          const selectedBranch = list.some((b) => b.key === userBranch)
            ? userBranch
            : list[0].key;
          if (selectedBranch !== branchKey) {
            setBranchKey(selectedBranch);
            localStorage.setItem("saffronBranch", selectedBranch);
          }
        })
        .catch(() => {});
    const menuUrl = isCustomer
      ? `/api/menu?${publicParams}`
      : signedInUser?.role === "admin"
        ? `/api/menu/all?${branchParams}`
        : `/api/menu?${branchParams}`;
    (signedInUser?.role === "admin" ? staffRequest(menuUrl) : fetch(menuUrl))
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => Array.isArray(d) && setMenu(d))
      .catch(() => {});
    (sessionStorage.getItem("saffronToken")
      ? staffRequest(`/api/orders?${branchParams}`)
      : Promise.resolve(null)
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => Array.isArray(d) && setOrders(d))
      .catch(() => {});
    if (signedInUser?.role === "admin")
      staffRequest(`/api/tables?${branchParams}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => Array.isArray(d) && setTableList(d))
        .catch(() => {});
    if (signedInUser?.role === "admin")
      staffRequest(`/api/categories/all?${branchParams}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => Array.isArray(d) && setCategoryList(d))
        .catch(() => {});
    let s;
    try {
      if (sessionStorage.getItem("saffronToken"))
        s = io({
          transports: ["websocket", "polling"],
          auth: { token: sessionStorage.getItem("saffronToken") },
        });
      s.on("order:new", (o) => {
        if (o.branchKey !== branchKey) return;
        setOrders((p) => [o, ...p]);
        if (location.pathname === "/kitchen" && window.AudioContext) {
          try {
            const C = window.AudioContext,
              ctx = new C(),
              osc = ctx.createOscillator(),
              gain = ctx.createGain();
            osc.frequency.value = 740;
            gain.gain.value = 0.035;
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.16);
            osc.onended = () => ctx.close();
          } catch {}
        }
      });
      s.on("order:update", (o) => {
        if (o.branchKey !== branchKey) return;
        setOrders((p) => p.map((x) => (x._id === o._id ? o : x)));
      });
    } catch {}
    return () => s?.disconnect();
  }, [branchKey, branchCurrency]);
  useEffect(() => {
    if (page !== "staff" || role !== "admin") return;
    let cancelled = false;
    setStaffLoading(true);
    setStaffError("");
    staffRequest("/api/users")
      .then(async (response) => {
        const body = await response.text();
        let data = null;
        if (body) {
          try {
            data = JSON.parse(body);
          } catch {
            throw new Error(
              `Staff service returned an unreadable response (HTTP ${response.status}). Check the API server and try again.`,
            );
          }
        }
        if (!response.ok)
          throw new Error(data?.error || `Could not load staff (HTTP ${response.status})`);
        if (!Array.isArray(data))
          throw new Error(
            `Staff service returned an empty or invalid response (HTTP ${response.status}). Check the API server and try again.`,
          );
        if (!cancelled) setStaffUsers(data);
      })
      .catch((error) => {
        if (!cancelled) setStaffError(error.message || "Could not load staff");
      })
      .finally(() => {
        if (!cancelled) setStaffLoading(false);
      });
    return () => { cancelled = true; };
  }, [page, role, branchKey, staffRetry]);
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("table")) return;
    const params = new URLSearchParams(location.search),
      t = params.get("table"),
      qr = params.get("qr");
    if (t && qr)
      fetch(
        `/api/orders/session/${encodeURIComponent(diningSession)}?table=${encodeURIComponent(t)}&qr=${encodeURIComponent(qr)}`,
      )
        .then((r) => (r.ok ? r.json() : []))
        .then(
          (list) =>
            list.length &&
            setOrders((p) => [
              ...list,
              ...p.filter((x) => !list.some((y) => y.orderId === x.orderId)),
            ]),
        )
        .catch(() => {});
  }, [diningSession]);
  useEffect(() => {
    if (page !== "tracking" || !activeOrder) return;
    const refresh = () =>
      fetch(`/api/orders/${encodeURIComponent(activeOrder)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then(
          (o) =>
            o &&
            setOrders((p) => [o, ...p.filter((x) => x.orderId !== o.orderId)]),
        )
        .catch(() => {});
    refresh();
    const timer = setInterval(refresh, 7000);
    return () => clearInterval(timer);
  }, [page, activeOrder]);
  useEffect(() => {
    if (toast) {
      let t = setTimeout(() => setToast(""), 2600);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const categories = [
    "All",
    ...new Set([
      ...menu.map((x) => x.category),
      ...categoryList.filter((x) => x.active).map((x) => x.name),
    ]),
  ];
  const visible = menu.filter(
    (x) =>
      (cat === "All" || x.category === cat) &&
      (x.name.toLowerCase().includes(query.toLowerCase()) ||
        x.description.toLowerCase().includes(query.toLowerCase())),
  );
  const cartItems = Object.entries(cart)
    .map(([id, qty]) => ({ ...menu.find((x) => x._id === id), qty }))
    .filter((x) => x._id);
  const qty = Object.values(cart).reduce((a, b) => a + b, 0);
  const subtotal = cartItems.reduce((a, x) => a + x.price * x.qty, 0);
  const tax = Math.round((subtotal * gstRate) / 100);
  const total = subtotal + tax;
  const active = orders.filter(
    (x) => !["Served", "Cancelled"].includes(x.status),
  );
  const isPaid = (o) => Boolean(paid[o._id] || o.paymentStatus === "Paid");
  const currentOrder = orders.find(
    (o) => o.orderId === (activeOrder || orders[0]?.orderId),
  );
  const notify = (m) => setToast(m);
  const add = (id, n = 1) =>
    setCart((p) => ({ ...p, [id]: Math.max(0, (p[id] || 0) + n) }));
  const submit = async () => {
    if (!cartItems.length || loading) return;
    setLoading(true);
    const o = {
      orderId: "ST-" + (1049 + orders.length - initialOrders.length),
      table,
      qrToken,
      diningSession,
      items: cartItems.map((x) => ({
        itemId: x._id,
        name: x.name,
        qty: x.qty,
        price: x.price,
      })),
      subtotal,
      tax,
      total,
      status: "New",
      createdAt: new Date().toISOString(),
      notes: instructions,
    };
    try {
      const r = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(o),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Could not place the order");
      Object.assign(o, data);
    } catch (e) {
      setLoading(false);
      notify(e.message || "Could not place the order");
      return;
    }
    setLoading(false);
    setOrders((p) => [o, ...p]);
    setActiveOrder(o.orderId);
    setCart({});
    setInstructions("");
    setPage("tracking");
    notify("Order sent to the kitchen");
  };
  const updateStatus = async (o, status, reason) => {
    try {
      const r = await staffRequest(`/api/orders/${o._id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, ...(reason ? { reason } : {}) }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Could not update the order");
      setOrders((p) => p.map((x) => (x._id === o._id ? data : x)));
      notify(`${o.orderId} · ${status}`);
    } catch (e) {
      notify(e.message || "Could not update the order");
    }
  };
  const doPay = async (o) => {
    if (isPaid(o)) return;
    try {
      const r = await staffRequest("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: o._id, method }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Could not collect payment");
      setOrders((p) => p.map((x) => (x._id === o._id ? data.order : x)));
    } catch (e) {
      notify(e.message || "Could not collect payment");
      return;
    }
    setPaid((p) => ({ ...p, [o._id]: true }));
    notify(`Payment collected for ${o.orderId}`);
  };
  const combinePay = async () => {
    if (selectedBillOrders.length < 2) return;
    const selectedCurrencyOrders = orders.filter((o) =>
      selectedBillOrders.includes(o._id),
    );
    if (
      selectedCurrencyOrders.some(
        (o) => o.currency !== selectedCurrencyOrders[0]?.currency,
      )
    ) {
      notify("Select orders with the same currency to combine their bill");
      return;
    }
    try {
      const r = await staffRequest("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderIds: selectedBillOrders,
          method,
          branchKey,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Could not settle these bills");
      setOrders((p) =>
        p.map((o) => d.orders.find((x) => x._id === o._id) || o),
      );
      setSelectedBillOrders([]);
      notify(`Combined bill settled · ${money(d.bill.total, d.bill.currency)}`);
    } catch (e) {
      notify(e.message || "Could not settle these bills");
    }
  };
  const go = (p) => {
    const route = STAFF_PAGE_ROUTES[p];
    if (route && location.pathname !== "/kitchen" && location.pathname !== route) {
      history.pushState({}, "", route);
    }
    setPage(p);
    setDrawer(false);
  };
  const Sidebar = () => (
    <aside className={`sidebar ${drawer ? "open" : ""}`}>
      <div className="brand">
        <div className="brand-mark">✳</div>
        <div>
          <b>The Waterfall Restaurant</b>
          {/* <small>RESTAURANT &amp; BAR</small> */}
        </div>
        <button className="close-nav" onClick={() => setDrawer(false)}>
          <X size={18} />
        </button>
      </div>
      <small className="nav-cap">WORKSPACE</small>
      <nav>
        {[
          [LayoutDashboard, "Overview", "overview"],
          [ClipboardList, "Orders", "orders"],
          [UtensilsCrossed, "Menu management", "menu"],
          [Tags, "Category management", "categories"],
          [BarChart3, "Sales reports", "reports"],
          [ReceiptText, "Billing counter", "billing"],
          [Grid2X2, "Tables & QR codes", "tables"],
        ]
          .filter(
            ([, , id]) =>
              role === "admin" ||
              id === "orders" ||
              (role === "cashier" && id === "billing") ||
              (role === "kitchen" && id === "overview"),
          )
          .map(([I, label, id]) => (
            <button
              key={id}
              className={`nav-link ${page === id ? "active" : ""}`}
              onClick={() => go(id)}
            >
              <I size={18} />
              {label}
              {id === "orders" && active.length > 0 && (
                <span className="nav-count">{active.length}</span>
              )}
            </button>
          ))}
      </nav>
      {role === "admin" && (
        <>
          <small className="nav-cap secondary-cap">MANAGE</small>
          <nav>
            <button
              className={`nav-link ${page === "staff" ? "active" : ""}`}
              onClick={() => go("staff")}
            >
              <Users size={18} />
              Staff & access
            </button>
            <button
              className={`nav-link ${page === "settings" ? "active" : ""}`}
              onClick={() => go("settings")}
            >
              <Settings size={18} />
              Settings
            </button>
          </nav>
        </>
      )}
      <div className="sidebar-bottom">
        <div className="help-card">
          <div className="help-icon">✳</div>
          <b>Need a hand?</b>
          <p>We’re here to help you run a smoother service.</p>
          <button onClick={() => notify("Support team notified")}>
            Get support <ArrowRight size={14} />
          </button>
        </div>
        <div className="user-row">
          <div className="avatar">AK</div>
          <div className="user-copy">
            <b>
              {JSON.parse(sessionStorage.getItem("saffronUser") || "null")
                ?.name || "Team member"}
            </b>
            <small>{role}</small>
          </div>
          <MoreHorizontal size={20} />
        </div>
      </div>
    </aside>
  );
  const Header = ({ title, sub, action }) => (
    <header className="topbar">
      <button className="menu-button" onClick={() => setDrawer(true)}>
        <MenuIcon />
      </button>
      <div className="crumb">
        <span>Workspace</span>
        <ChevronRight size={13} />
        <b>{title}</b>
      </div>
      {role === "admin" && branches.length > 1 && (
        <select
          className="topbar-branch-select"
          aria-label="Select branch"
          value={branchKey}
          onChange={(event) => {
            const next = event.target.value;
            setBranchKey(next);
            localStorage.setItem("saffronBranch", next);
          }}
        >
          {branches.map((branch) => (
            <option key={branch.key} value={branch.key}>
              {branch.name} · {branch.currency}
            </option>
          ))}
        </select>
      )}
      <div className="top-actions">
        <div className="service-pill">
          <i /> Service live
        </div>
        <button
          className="icon-button"
          onClick={() => notify("You’re all caught up")}
        >
          <Bell size={18} />
          <i />
        </button>
        <span className="top-sep" />
        <button
          className="profile-mini"
          onClick={() => {
            sessionStorage.removeItem("saffronToken");
            sessionStorage.removeItem("saffronUser");
            location.reload();
          }}
        >
          <span>{role.slice(0, 2).toUpperCase()}</span>
          <LogOut size={14} />
        </button>
        {action}
      </div>
    </header>
  );
  const PanelTitle = ({ eyebrow, title, sub, right }) => (
    <div className="panel-title">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {right}
    </div>
  );
  const MenuCard = ({ x }) => (
    <article className="food-card">
      <div
        className="food-img"
        style={{ backgroundImage: `url(${x.imageUrl || img(x.image || 0)})` }}
      >
        {x.popular && <span className="popular-tag">Popular</span>}
        <span className={`food-mark ${x.veg ? "veg" : "nonveg"}`}>
          <i />
        </span>
      </div>
      <div className="food-body">
        <div className="food-category">{x.category}</div>
        <h3>{x.name}</h3>
        <p>{x.description}</p>
        <div className="food-bottom">
          <b>{money(x.price, x.currency || branchCurrency)}</b>
          <button
            className={`add-btn ${cart[x._id] ? "has-qty" : ""}`}
            onClick={() => add(x._id)}
          >
            {cart[x._id] ? (
              <>
                <Minus size={14} />
                {cart[x._id]}
                <Plus size={14} />
              </>
            ) : (
              <>
                <Plus size={15} /> Add
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
  if (page === "customer" || page === "tracking") {
    return (
      <div className="customer-app">
        <header className="customer-header">
          <div className="customer-brand">
            <i>✳</i>
            <span>
              <b>The Waterfall Restaurant</b>
              {/* <small>RESTAURANT</small> */}
            </span>
          </div>
          <div className="table-chip">
            <ScanLine size={15} /> TABLE {table}
          </div>
        </header>
        {page === "tracking" ? (
          <main className="tracking-wrap">
            <div className="track-icon">
              <PackageCheck size={31} />
            </div>
            <span className="eyebrow">ORDER CONFIRMED</span>
            <h1>Your table is in good hands.</h1>
            <p>
              Your order is with our kitchen. Settle your bill at the counter
              after your meal.
            </p>
            <div className="order-ticket">
              <div>
                <span>ORDER ID</span>
                <b>{activeOrder || orders[0]?.orderId}</b>
              </div>
              <span className="unpaid-pill">UNPAID · PAY AT COUNTER</span>
            </div>
            {currentOrder && (
              <div className="tracking-order-lines">
                <div className="tracking-order-heading">
                  <b>Order details</b>
                  <span>{currentOrder.status}</span>
                </div>
                {currentOrder.items.map((item, i) => (
                  <div key={i}>
                    <span>
                      {item.qty} × {item.name}
                    </span>
                    <b>{money(item.qty * item.price, currentOrder.currency)}</b>
                  </div>
                ))}
                <div className="tracking-order-total">
                  <b>Estimated total · pay at counter</b>
                  <b>{money(currentOrder.total, currentOrder.currency)}</b>
                </div>
              </div>
            )}
            <div className="track-steps">
              {["New", "Preparing", "Ready", "Served"].map((s, i) => {
                let current = orders.find(
                  (o) => o.orderId === (activeOrder || orders[0]?.orderId),
                )?.status;
                let index = ["New", "Preparing", "Ready", "Served"].indexOf(
                  current,
                );
                return (
                  <div
                    className={`track-step ${index >= i ? "done" : ""}`}
                    key={s}
                  >
                    <span>{index >= i ? <Check size={14} /> : i + 1}</span>
                    <b>{s}</b>
                    {i < 3 && <i />}
                  </div>
                );
              })}
            </div>
            {orders.filter(
              (o) =>
                o.diningSession === diningSession &&
                o.orderId !== (activeOrder || orders[0]?.orderId),
            ).length > 0 && (
              <section className="session-history">
                <span className="eyebrow">THIS TABLE SESSION</span>
                <h2>Your previous orders</h2>
                {orders
                  .filter(
                    (o) =>
                      o.diningSession === diningSession &&
                      o.orderId !== (activeOrder || orders[0]?.orderId),
                  )
                  .map((o) => (
                    <button
                      key={o.orderId}
                      onClick={() => setActiveOrder(o.orderId)}
                    >
                      <span>
                        <b>{o.orderId}</b>
                        <small>
                          {o.status} · {o.items.length} items
                        </small>
                      </span>
                      <strong>{money(o.total, o.currency)}</strong>
                    </button>
                  ))}
              </section>
            )}
            <button className="text-button" onClick={() => setPage("customer")}>
              ← Back to menu
            </button>
          </main>
        ) : (
          <>
            <section className="customer-hero">
              <div>
                <span className="hero-kicker">
                  <i /> GOOD FOOD, GREAT COMPANY
                </span>
                <h1>
                  A little something
                  <br />
                  to <em>look forward to.</em>
                </h1>
                <p>Take your time. We’ll bring the good stuff to you.</p>
              </div>
              <div className="hero-img" />
            </section>
            <main className="customer-menu">
              <div className="menu-head">
                <div>
                  <small>MADE WITH CARE, JUST FOR YOU</small>
                  <h2>Our menu</h2>
                </div>
                <div className="searchbox">
                  <Search size={17} />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Find something delicious..."
                  />
                </div>
              </div>
              <div className="category-row">
                {categories.map((c) => (
                  <button
                    className={cat === c ? "selected" : ""}
                    onClick={() => setCat(c)}
                    key={c}
                  >
                    {c}
                  </button>
                ))}
              </div>
              {visible.some((x) => x.popular) && cat === "All" && (
                <div className="section-caption">
                  <span>GUEST FAVOURITES</span>
                  <i />
                </div>
              )}
              <div className="food-grid">
                {visible.map((x) => (
                  <MenuCard key={x._id} x={x} />
                ))}
              </div>
            </main>
            {qty > 0 && (
              <div className="cart-bar">
                <div>
                  <span className="cart-bubble">{qty}</span>
                  <b>{qty} items</b>
                  <small>
                    {money(subtotal)} · taxes calculated at checkout
                  </small>
                </div>
                <button onClick={() => setModal("cart")}>
                  Review order <ArrowRight size={17} />
                </button>
              </div>
            )}
            <footer className="customer-footer">
              ✳ &nbsp; THE WATERFALL RESTAURANT{" "}
              <span>Good food tastes better together.</span>
            </footer>
            {modal === "cart" && (
              <div className="modal-backdrop" onClick={() => setModal("")}>
                <div
                  className="cart-modal"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="modal-head">
                    <div>
                      <span className="eyebrow">TABLE {table}</span>
                      <h2>Your order</h2>
                    </div>
                    <button
                      className="icon-button"
                      onClick={() => setModal("")}
                    >
                      <X />
                    </button>
                  </div>
                  {cartItems.map((x) => (
                    <div className="cart-line" key={x._id}>
                      <div>
                        <b>{x.name}</b>
                        <small>
                          {money(x.price, x.currency || branchCurrency)} each
                        </small>
                      </div>
                      <div className="qty-control">
                        <button onClick={() => add(x._id, -1)}>
                          <Minus size={14} />
                        </button>
                        <b>{x.qty}</b>
                        <button onClick={() => add(x._id)}>
                          <Plus size={14} />
                        </button>
                      </div>
                      <strong>
                        {money(x.price * x.qty, x.currency || branchCurrency)}
                      </strong>
                    </div>
                  ))}
                  <div className="bill-summary">
                    <div>
                      <span>Subtotal</span>
                      <b>{money(subtotal)}</b>
                    </div>
                    <div>
                      <span>GST ({gstRate}%)</span>
                      <b>{money(tax)}</b>
                    </div>
                    <div className="bill-total">
                      <b>Total due at counter</b>
                      <b>{money(total)}</b>
                    </div>
                  </div>
                  <div className="pay-later-note">
                    <ReceiptText size={17} />
                    <span>
                      <b>No payment now</b>
                      <small>
                        Enjoy your meal. Pay at the billing counter.
                      </small>
                    </span>
                  </div>
                  <button
                    className="primary-btn full"
                    disabled={loading}
                    onClick={submit}
                  >
                    {loading ? (
                      "Sending to the kitchen…"
                    ) : (
                      <>
                        Place order <ArrowRight size={17} />
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
        {toast && (
          <div className="toast">
            <Check size={16} />
            {toast}
          </div>
        )}
      </div>
    );
  }
  const ReportsPage = () => {
    const today = new Date().toISOString().slice(0, 10);
    const [from, setFrom] = useState(today),
      [to, setTo] = useState(today),
      [report, setReport] = useState(null),
      [itemsReport, setItemsReport] = useState([]),
      [reportLoading, setReportLoading] = useState(true),
      [reportError, setReportError] = useState(""),
      [reportRetry, setReportRetry] = useState(0);
    useEffect(() => {
      let cancelled = false;
      setReportLoading(true);
      setReportError("");
      const params = new URLSearchParams({
        from: new Date(`${from}T00:00:00`).toISOString(),
        to: new Date(`${to}T23:59:59.999`).toISOString(),
      });
      params.set("branchKey", branchKey);
      const headers = {
        Authorization: `Bearer ${sessionStorage.getItem("saffronToken") || ""}`,
      };
      Promise.all([
        fetch(`/api/reports/summary?${params}`, { headers }).then(async (r) => {
          const d = await r.json();
          if (!r.ok) throw Error(d.error || "Could not load report");
          return d;
        }),
        fetch(`/api/reports/items?${params}`, { headers }).then(async (r) => {
          const d = await r.json();
          if (!r.ok) throw Error(d.error || "Could not load item sales");
          return d;
        }),
      ])
        .then(([summary, itemRows]) => {
          if (!cancelled) {
            setReport(summary);
            setItemsReport(itemRows);
          }
        })
        .catch((e) => {
          if (!cancelled) setReportError(e.message);
        })
        .finally(() => {
          if (!cancelled) setReportLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }, [from, to, branchKey, reportRetry]);
    return (
      <>
        <Header title="Sales reports" />
        <main className="main-content">
          <PanelTitle
            eyebrow="RESTAURANT PERFORMANCE"
            title="Sales reports"
            sub="Track orders placed and payments collected for a selected period."
          />
          <div
            className="settings-card surface report-date-filters"
            style={{
              display: "flex",
              gap: 16,
              alignItems: "end",
              flexWrap: "wrap",
            }}
          >
            <label>
              <span>From</span>
              <input
                type="date"
                value={from}
                max={to}
                onChange={(e) => setFrom(e.target.value)}
              />
            </label>
            <label>
              <span>To</span>
              <input
                type="date"
                value={to}
                min={from}
                onChange={(e) => setTo(e.target.value)}
              />
            </label>
          </div>
          {reportLoading ? (
            <div className="surface report-state" role="status">
              <span className="report-state-icon"><RefreshCw size={20} /></span>
              <h3>Preparing your report</h3>
              <p>Gathering orders and payment totals for this date range.</p>
            </div>
          ) : reportError ? (
            <div className="surface report-state report-state-error" role="alert">
              <span className="report-state-icon"><RefreshCw size={20} /></span>
              <h3>We couldn’t load this report</h3>
              <p>{reportError}</p>
              <button className="outline-btn" onClick={() => setReportRetry((n) => n + 1)}>
                <RefreshCw size={15} /> Try again
              </button>
            </div>
          ) : (
            report && (
              <>
                <div className="stat-grid">
                  <div className="stat-card surface">
                    <small>ORDERS</small>
                    <strong>{report.orders.count}</strong>
                    <span>excluding cancelled</span>
                  </div>
                  <div className="stat-card surface">
                    <small>ORDER VALUE</small>
                    <strong>{money(report.orders.sales)}</strong>
                    <span>
                      average {money(Math.round(report.orders.average))} per
                      order
                    </span>
                  </div>
                  <div className="stat-card surface">
                    <small>PAYMENTS COLLECTED</small>
                    <strong>{money(report.payments.collected)}</strong>
                    <span>{report.payments.count} payment records</span>
                  </div>
                </div>
                <section
                  className="surface"
                  style={{ padding: 24, marginTop: 20 }}
                >
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">POPULAR ITEMS</span>
                      <h2>Item sales</h2>
                    </div>
                  </div>
                  {itemsReport.length === 0 ? (
                    <p>No orders in this date range.</p>
                  ) : (
                    <div className="report-item-list">
                      {itemsReport.map((row) => (
                        <div
                          key={row._id}
                          style={{
                            display: "grid",
                            gridTemplateColumns: "1fr auto auto",
                            gap: 24,
                            padding: "14px 0",
                            borderBottom: "1px solid var(--line,#e8e3d8)",
                          }}
                        >
                          <b>{row._id}</b>
                          <span>{row.quantity} sold</span>
                          <strong>{money(row.sales)}</strong>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </>
            )
          )}
        </main>
      </>
    );
  };
  const todayOrders = orders.filter(
    (o) =>
      new Date(o.createdAt).toDateString() === new Date().toDateString() &&
      o.status !== "Cancelled",
  );
  const todaySales = todayOrders.reduce((sum, o) => {
    if ((o.currency || "INR") === branchCurrency) return sum + o.total;
    const sourceExponent = Number(
      o.currencyExponent ?? minorDigits(o.currency || "INR"),
    );
    const targetExponent = minorDigits(branchCurrency);
    const sourceRate = Number(o.exchangeRate || 1);
    return (
      sum +
      Math.round(
        (Number(o.total) / 10 ** sourceExponent / sourceRate) *
          exchangeRate *
          10 ** targetExponent,
      )
    );
  }, 0);
  const awaitingPayment = orders.filter((o) => !isPaid(o)).length;
  const statData = [
    ["Gross sales today", money(todaySales), "From today’s orders", TrendingUp],
    [
      "Orders today",
      String(todayOrders.length),
      "Since opening",
      ClipboardList,
    ],
    [
      "Pending orders",
      String(orders.filter((o) => o.status === "New").length),
      "Waiting for kitchen",
      ClipboardList,
    ],
    [
      "Being prepared",
      String(orders.filter((o) => o.status === "Preparing").length),
      "In the kitchen",
      ChefHat,
    ],
    [
      "Unpaid bills",
      String(awaitingPayment),
      "Settled at the counter",
      ReceiptText,
    ],
    [
      "Occupied tables",
      String(new Set(active.map((o) => o.table)).size),
      "Tables in service",
      Grid2X2,
    ],
  ];
  const dateLabel = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const OrderCard = ({ o }) => (
    <article className={`order-card ${o.status === "New" ? "new-order" : ""}`}>
      <div className="order-card-top">
        <b>{o.orderId}</b>
        <span className={`status status-${o.status.toLowerCase()}`}>
          {o.status}
        </span>
      </div>
      <div className="order-tableline">
        <span className="table-label">{o.table}</span>
        <span>
          <Clock3 size={13} />{" "}
          {Math.max(
            1,
            Math.floor((Date.now() - new Date(o.createdAt)) / 60000),
          )}{" "}
          min ago
        </span>
      </div>
      <div className="order-items">
        {o.items.map((i, n) => (
          <div key={n}>
            <span>
              <b>{i.qty}×</b> {i.name}
            </span>
            <span>{money(i.price * i.qty, o.currency)}</span>
          </div>
        ))}
      </div>
      {o.notes && (
        <div className="order-note">
          <span>NOTE</span>
          {o.notes}
        </div>
      )}
      <div className="order-card-bottom">
        <b>{money(o.total, o.currency)}</b>
        {o.status === "New" ? (
          <button
            className="order-action gold"
            onClick={() => updateStatus(o, "Preparing")}
          >
            Start preparing <ArrowRight size={14} />
          </button>
        ) : o.status === "Preparing" ? (
          <button
            className="order-action green"
            onClick={() => updateStatus(o, "Ready")}
          >
            Mark ready <Check size={14} />
          </button>
        ) : o.status === "Ready" ? (
          <button
            className="order-action green"
            onClick={() => updateStatus(o, "Served")}
          >
            Mark served <Check size={14} />
          </button>
        ) : o.status === "Cancelled" ? (
          <span className="served-label">Cancelled</span>
        ) : (
          <span className="served-label">
            <Check size={14} /> Served
          </span>
        )}
        {!["Served", "Cancelled"].includes(o.status) && (
          <button
            className="quiet-link"
            onClick={() => {
              const reason = window.prompt(
                `Reason for cancelling ${o.orderId}?`,
              );
              if (reason?.trim()) updateStatus(o, "Cancelled", reason.trim());
            }}
          >
            Cancel order
          </button>
        )}
      </div>
    </article>
  );
  const Dashboard = () => (
    <>
      <Header title="Overview" />
      <main className="main-content">
        <PanelTitle
          eyebrow="SUNDAY, 11 OCTOBER"
          title="Good afternoon, Arjun"
          sub="Here’s what’s happening at The Waterfall Restaurant today."
          right={
            <button className="outline-btn" onClick={() => setPage("orders")}>
              <ClipboardList size={16} /> View all orders{" "}
              <ArrowRight size={15} />
            </button>
          }
        />
        <div className="stat-grid">
          {statData.map(([label, value, trend, I], i) => (
            <article className="stat-card" key={label}>
              <div className="stat-head">
                <span>{label}</span>
                <i>
                  <I size={17} />
                </i>
              </div>
              <strong>{value}</strong>
              <small className={i < 3 ? "trend-up" : ""}>
                {i < 3 && <TrendingUp size={13} />} {trend}
              </small>
            </article>
          ))}
        </div>
        <div className="dashboard-grid">
          <section className="surface order-queue">
            <div className="surface-head">
              <div>
                <h2>
                  Live order queue <span className="live-dot" />
                </h2>
                <p>Keep service moving smoothly.</p>
              </div>
              <button className="quiet-link" onClick={() => setPage("orders")}>
                See all <ArrowRight size={15} />
              </button>
            </div>
            {active.length ? (
              <div className="mini-orders">
                {active.slice(0, 3).map((o) => (
                  <div className="mini-order" key={o._id}>
                    <span className="mini-order-icon">
                      <UtensilsCrossed size={17} />
                    </span>
                    <div className="mini-order-copy">
                      <b>
                        {o.orderId}
                        <i className={`mini-dot ${o.status.toLowerCase()}`} />
                      </b>
                      <small>
                        {o.table} · {o.items.reduce((a, x) => a + x.qty, 0)}{" "}
                        items · {o.status}
                      </small>
                    </div>
                    <strong>{money(o.total, o.currency)}</strong>
                    <button
                      className="row-arrow"
                      onClick={() => setPage("orders")}
                    >
                      <ChevronRight size={17} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <ClipboardList />
                <p>All caught up. New orders appear here.</p>
              </div>
            )}
            <button className="queue-cta" onClick={() => setPage("orders")}>
              Open order board <ArrowRight size={15} />
            </button>
          </section>
          <section className="surface service-card">
            <div className="surface-head">
              <div>
                <h2>Service pulse</h2>
                <p>A little snapshot of today.</p>
              </div>
              <span className="tiny-live">LIVE</span>
            </div>
            <div className="pulse-number">
              <b>84</b>
              <span>orders so far today</span>
            </div>
            <div className="pulse-content">
              <div className="pulse-bars">
                {[
                  28, 46, 35, 68, 52, 88, 57, 74, 48, 96, 65, 81, 46, 66, 98, 58,
                  72, 45, 86, 52, 76, 40, 64, 92,
                ].map((x, i) => (
                  <i key={i} style={{ height: x + "%" }} />
                ))}
              </div>
              <label className="order-instructions">
                A note for our kitchen
                <textarea
                  value={instructions}
                  onChange={(e) =>
                    setInstructions(e.target.value.slice(0, 300))
                  }
                  placeholder="Less spicy, no onions, or anything else we should know…"
                  maxLength={300}
                />
              </label>
            </div>
            <div className="pulse-foot">
              <span>
                <i /> Orders per hour
              </span>
              <b>Peak · 1–2 pm</b>
            </div>
          </section>
        </div>
        <div className="dashboard-bottom">
          <section className="surface table-glance">
            <div className="surface-head">
              <div>
                <h2>Your tables</h2>
                <p>A quick look across the dining room.</p>
              </div>
              <button className="quiet-link" onClick={() => setPage("tables")}>
                Manage tables <ArrowRight size={15} />
              </button>
            </div>
            <div className="table-pills">
              {tableList.map(({ number: t }) => {
                let used = active.find((o) => o.table === t);
                return (
                  <button
                    key={t}
                    className={used ? "occupied" : ""}
                    onClick={() => setPage("tables")}
                  >
                    <b>{t}</b>
                    <small>{used ? "In service" : "Available"}</small>
                  </button>
                );
              })}
            </div>
          </section>
          <section className="surface tip-card">
            <span className="tip-icon">✳</span>
            <div>
              <span className="eyebrow">A SMALL WIN</span>
              <h3>Your guests’ favourite</h3>
              <p>
                Butter Chicken is leading today with <b>18 orders</b>. Keep the
                kitchen prepped.
              </p>
            </div>
            <span className="tip-emoji">✦</span>
          </section>
        </div>
      </main>
    </>
  );
  const OrdersPage = () => (
    <>
      <Header
        title={location.pathname === "/kitchen" ? "Kitchen display" : "Orders"}
        action={
          <button
            className="outline-btn small-only"
            onClick={() => notify("Order board is up to date")}
          >
            <RefreshCw size={15} /> Refresh
          </button>
        }
      />
      <main className="main-content">
        <PanelTitle
          eyebrow={
            location.pathname === "/kitchen"
              ? "KITCHEN DISPLAY"
              : "SERVICE FLOOR"
          }
          title={
            location.pathname === "/kitchen"
              ? "Kitchen order board"
              : "Order board"
          }
          sub={
            location.pathname === "/kitchen"
              ? "New tickets arrive live. Keep the pass moving."
              : "Track every table from first order to last plate."
          }
        />
        <div className="billing-search surface history-search">
          <Search size={17} />
          <input
            value={lookup}
            onChange={(e) => setLookup(e.target.value)}
            placeholder="Search order ID or table number..."
          />
        </div>
        <div className="filter-tabs">
          {["All", "New", "Preparing", "Ready", "Served"].map((f) => (
            <button
              onClick={() => setFilter(f)}
              className={filter === f ? "selected" : ""}
              key={f}
            >
              {f}
              <span>
                {f === "All"
                  ? orders.length
                  : orders.filter((o) => o.status === f).length}
              </span>
            </button>
          ))}
        </div>
        <div className="order-board">
          {(location.pathname === "/kitchen"
            ? ["New", "Preparing", "Ready"]
            : ["New", "Preparing", "Ready", "Served"]
          )
            .filter((s) => filter === "All" || filter === s)
            .map((s) => (
              <section className="order-column" key={s}>
                <div className="column-head">
                  <span className={`column-dot ${s.toLowerCase()}`} />
                  <b>{s}</b>
                  <span className="column-count">
                    {orders.filter((o) => o.status === s).length}
                  </span>
                  <MoreHorizontal size={17} />
                </div>
                {orders
                  .filter(
                    (o) =>
                      o.status === s &&
                      (!lookup ||
                        o.orderId
                          .toLowerCase()
                          .includes(lookup.toLowerCase()) ||
                        o.table.toLowerCase().includes(lookup.toLowerCase())),
                  )
                  .map((o) => (
                    <OrderCard key={o._id} o={o} />
                  ))}
                {!orders.some((o) => o.status === s) && (
                  <div className="column-empty">Nothing here yet</div>
                )}
              </section>
            ))}
        </div>
      </main>
    </>
  );
  const Billing = () => {
    const found = orders.filter(
      (o) =>
        !lookup ||
        o.orderId.toLowerCase().includes(lookup.toLowerCase()) ||
        o.table.toLowerCase().includes(lookup.toLowerCase()),
    );
    return (
      <>
        <Header title="Billing counter" />
        <main className="main-content">
          <PanelTitle
            eyebrow="FRONT OF HOUSE"
            title="Billing counter"
            sub="Look up an order, settle the bill, and send your guests off smiling."
          />
          <div className="billing-search surface">
            <Search size={18} />
            <input
              value={lookup}
              onChange={(e) => setLookup(e.target.value)}
              placeholder="Search by order ID or table number..."
            />
            <button
              className="primary-btn"
              onClick={() =>
                notify(
                  found.length
                    ? `${found.length} order${found.length > 1 ? "s" : ""} found`
                    : "No matching orders",
                )
              }
            >
              Find order
            </button>
          </div>
          <div className="billing-counters">
            <span>
              <i className="unpaid-dot" /> Unpaid{" "}
              <b>{orders.filter((o) => !isPaid(o)).length}</b>
            </span>
            <span>
              <i className="paid-dot" /> Paid{" "}
              <b>{orders.filter(isPaid).length}</b>
            </span>
            <span className="counter-right">
              PAYMENT DUE AFTER THE MEAL{" "}
              {selectedBillOrders.length > 1 && (
                <button className="combine-bills" onClick={combinePay}>
                  Combine {selectedBillOrders.length} and collect{" "}
                  {money(
                    orders
                      .filter((o) => selectedBillOrders.includes(o._id))
                      .reduce((s, o) => s + o.total, 0),
                    orders.find((o) => selectedBillOrders.includes(o._id))
                      ?.currency || branchCurrency,
                  )}
                </button>
              )}
            </span>
          </div>
          <div className="bill-list">
            {found.map((o) => (
              <article className="bill-card surface" key={o._id}>
                <div className="bill-card-top">
                  <div className="bill-id">
                    {!isPaid(o) && o.status === "Served" && (
                      <input
                        className="bill-checkbox"
                        type="checkbox"
                        aria-label={`Select ${o.orderId} to combine`}
                        checked={selectedBillOrders.includes(o._id)}
                        onChange={(e) =>
                          setSelectedBillOrders((p) =>
                            e.target.checked
                              ? [...p, o._id]
                              : p.filter((id) => id !== o._id),
                          )
                        }
                      />
                    )}
                    <span className="bill-receipt-icon">
                      <ReceiptText size={19} />
                    </span>
                    <div>
                      <b>{o.orderId}</b>
                      <small>
                        {o.table} <i />{" "}
                        {new Date(o.createdAt).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        <i /> {o.status}
                      </small>
                    </div>
                  </div>
                  <span
                    className={`payment-status ${isPaid(o) ? "paid" : "unpaid"}`}
                  >
                    {isPaid(o) ? "PAID" : "UNPAID"}
                  </span>
                </div>
                <div className="bill-body">
                  <div className="bill-items-table">
                    <div className="bill-th">
                      <span>ITEM</span>
                      <span>QTY</span>
                      <span>PRICE</span>
                      <span>AMOUNT</span>
                    </div>
                    {o.items.map((it, i) => (
                      <div className="bill-tr" key={i}>
                        <span>{it.name}</span>
                        <span>{it.qty}</span>
                        <span>{money(it.price, o.currency)}</span>
                        <b>{money(it.qty * it.price, o.currency)}</b>
                      </div>
                    ))}
                  </div>
                  <div className="bill-aside">
                    <div>
                      <span>Subtotal</span>
                      <b>
                        {money(
                          o.subtotal ?? Math.round(o.total / 1.05),
                          o.currency,
                        )}
                      </b>
                    </div>
                    <div>
                      <span>GST (5%)</span>
                      <b>
                        {money(
                          o.tax ?? o.total - Math.round(o.total / 1.05),
                          o.currency,
                        )}
                      </b>
                    </div>
                    <div className="aside-total">
                      <b>Total due</b>
                      <b>{money(o.total, o.currency)}</b>
                    </div>
                  </div>
                </div>
                <div className="bill-card-footer">
                  <div className="method-select">
                    <label>COLLECT VIA</label>
                    <select
                      value={method}
                      onChange={(e) => setMethod(e.target.value)}
                    >
                      <option>UPI</option>
                      <option>Cash</option>
                      <option>Card</option>
                      <option>Other</option>
                    </select>
                  </div>
                  <button
                    className="outline-btn"
                    onClick={() => window.print()}
                  >
                    <Printer size={16} /> Print bill
                  </button>
                  <button
                    className={`primary-btn ${isPaid(o) ? "paid-btn" : ""}`}
                    disabled={isPaid(o) || o.status !== "Served"}
                    onClick={() => doPay(o)}
                  >
                    {isPaid(o) ? (
                      <>
                        <Check size={16} /> Payment received
                      </>
                    ) : o.status !== "Served" ? (
                      <>Available after serving</>
                    ) : (
                      <>
                        <IndianRupee size={16} /> Collect{" "}
                        {money(o.total, o.currency)}
                      </>
                    )}
                  </button>
                </div>
              </article>
            ))}
          </div>
          {!found.length && (
            <div className="surface empty-billing">
              <Search size={28} />
              <h3>No orders match that search</h3>
              <p>Try a different order ID or table number.</p>
            </div>
          )}
        </main>
      </>
    );
  };
  const MenuAdmin = () => (
    <>
      <Header
        title="Menu management"
        action={
          <div className="header-buttons">
            <button className="outline-btn" onClick={() => go("categories")}>
              <Tags size={15} /> Categories
            </button>
            <button
              className="primary-btn"
              onClick={() => {
                setSelected(null);
                setModal("item");
              }}
            >
              <Plus size={16} /> Add menu item
            </button>
          </div>
        }
      />
      <main className="main-content">
        <PanelTitle
          eyebrow="YOUR KITCHEN, YOUR CALL"
          title="Menu management"
          sub="Keep your menu fresh and your kitchen in control."
        />
        <div className="menu-admin-toolbar">
          <div className="filter-tabs small-filter">
            {categories.map((c) => (
              <button
                key={c}
                className={category === c ? "selected" : ""}
                onClick={() => setCategory(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <span className="item-count">{menu.length} items on your menu</span>
        </div>
        <div className="admin-menu-list">
          {menu
            .filter((x) => category === "All" || category === x.category)
            .map((x) => (
              <article className="admin-menu-row surface" key={x._id}>
                <img src={x.imageUrl || img(x.image || 0)} />
                <span className={`food-mark ${x.veg ? "veg" : "nonveg"}`}>
                  <i />
                </span>
                <div className="admin-item-copy">
                  <b>{x.name}</b>
                  <small>
                    {x.category} · {x.description}
                  </small>
                </div>
                <strong>{money(x.price, x.currency || branchCurrency)}</strong>
                <button
                  className={`availability ${x.available ? "available" : "unavailable"}`}
                  onClick={async () => {
                    try {
                      const r = await staffRequest(`/api/menu/${x._id}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ available: !x.available }),
                      });
                      const d = await r.json();
                      if (!r.ok)
                        throw new Error(
                          d.error || "Could not update availability",
                        );
                      setMenu((p) => p.map((i) => (i._id === x._id ? d : i)));
                    } catch (e) {
                      notify(e.message || "Could not update availability");
                    }
                  }}
                >
                  <i />
                  {x.available ? "Available" : "Sold out"}
                </button>
                <button
                  className="icon-button"
                  onClick={() => {
                    setSelected(x);
                    setModal("item");
                  }}
                >
                  <MoreHorizontal size={19} />
                </button>
              </article>
            ))}
        </div>
      </main>
    </>
  );
  const CategoriesPage = () => (
    <>
      <Header
        title="Category management"
        action={
          <button className="primary-btn" onClick={() => setModal("category")}>
            <Plus size={16} /> Add category
          </button>
        }
      />
      <main className="main-content">
        <PanelTitle
          eyebrow="ORGANIZE THE MENU"
          title="Menu categories"
          sub="Arrange the menu so guests can find what they’re craving."
        />
        <div className="category-admin-list">
          {categoryList.map((c) => (
            <article className="surface category-admin-row" key={c._id}>
              <span className="category-admin-icon">
                <Tags size={17} />
              </span>
              <div>
                <b>{c.name}</b>
                <small>
                  {menu.filter((x) => x.category === c.name).length} menu items
                </small>
              </div>
              <span
                className={`availability ${c.active ? "available" : "unavailable"}`}
              >
                <i />
                {c.active ? "Active" : "Hidden"}
              </span>
              <button
                className="outline-btn"
                onClick={async () => {
                  try {
                    const r = await staffRequest(`/api/categories/${c._id}`, {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ active: !c.active }),
                    });
                    const d = await r.json();
                    if (!r.ok) throw Error(d.error);
                    setCategoryList((p) =>
                      p.map((x) => (x._id === c._id ? d : x)),
                    );
                    notify("Category updated");
                  } catch (e) {
                    notify(e.message || "Could not update category");
                  }
                }}
              >
                {c.active ? "Hide category" : "Activate"}
              </button>
            </article>
          ))}
          {!categoryList.length && (
            <div className="surface empty-billing category-empty">
              <span className="category-empty-icon"><Tags size={20} /></span>
              <h3>No categories yet</h3>
              <p>Create your first category to start organizing the menu.</p>
              <button className="primary-btn" onClick={() => setModal("category")}>
                <Plus size={16} /> Create a category
              </button>
            </div>
          )}
        </div>
      </main>
    </>
  );
  const Tables = () => (
    <>
      <Header
        title="Tables & QR codes"
        action={
          <button
            className="primary-btn"
            onClick={() => {
              setSelected(null);
              setModal("table");
            }}
          >
            <Plus size={16} /> Add table
          </button>
        }
      />
      <main className="main-content">
        <PanelTitle
          eyebrow="THE DINING ROOM"
          title="Tables & QR codes"
          sub="Every table has its own menu link. Guests scan, order, and settle up at the counter."
        />
        <div className="qr-banner">
          <div className="qr-banner-icon">
            <ScanLine />
          </div>
          <div>
            <b>Ready to welcome someone new?</b>
            <p>
              Print a table’s QR code and place it on their table. The table
              number comes through with every order.
            </p>
          </div>
          <button
            className="outline-btn"
            onClick={() =>
              notify("Choose a table below to download its QR code")
            }
          >
            <Download size={16} /> QR print guide
          </button>
        </div>
        <div className="table-admin-grid">
          {tableList.map(({ number: t, qrToken }) => {
            let occupied = active.some((o) => o.table === t);
            return (
              <article className="table-admin-card surface" key={t}>
                <div className="table-admin-top">
                  <span
                    className={`table-status ${occupied ? "busy" : "free"}`}
                  >
                    <i />
                    {occupied ? "In service" : "Available"}
                  </span>
                  <button
                    className="icon-button"
                    onClick={() => notify(`${t} settings`)}
                  >
                    <MoreHorizontal size={18} />
                  </button>
                </div>
                <h3>{t}</h3>
                <p>
                  {occupied
                    ? `${active.find((o) => o.table === t)?.orderId} · ${active.find((o) => o.table === t)?.status}`
                    : "Ready for guests"}
                </p>
                <div className="table-admin-actions">
                  <button
                    className="outline-btn"
                    onClick={() => downloadQR(t, qrToken)}
                  >
                    <Download size={15} /> Download QR
                  </button>
                  <button
                    className="quiet-link"
                    onClick={() => {
                      setTable(t);
                      history.pushState({}, "", `?table=${t}&qr=${qrToken}`);
                      location.reload();
                      setPage("customer");
                    }}
                  >
                    Preview menu <ArrowRight size={14} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </>
  );
  async function downloadQR(t, token) {
    try {
      const data = await QRCode.toDataURL(
        `${location.origin}/menu?table=${t}&qr=${token}`,
        { width: 720, margin: 2, color: { dark: "#123e32", light: "#ffffff" } },
      );
      let a = document.createElement("a");
      a.href = data;
      a.download = `saffron-table-${t}-qr.png`;
      a.click();
    } catch {}
  }
  const Staff = () => {
    const signedInUser = JSON.parse(sessionStorage.getItem("saffronUser") || "null");
    const updateStaffAccess = async (user) => {
      const active = !user.active;
      if (!active && String(user._id) === String(signedInUser?.id)) {
        notify("You cannot remove your own administrator access");
        return;
      }
      const action = active ? "restore access to" : "remove access for";
      if (!window.confirm(`Are you sure you want to ${action} ${user.name}?`)) return;
      setStaffActionId(user._id);
      try {
        const response = await staffRequest(`/api/users/${encodeURIComponent(user._id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ active }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not update staff access");
        setStaffUsers((current) => current.map((item) => item._id === data._id ? data : item));
        setStaffActionId("");
        notify(active ? "Staff access restored" : "Staff access removed");
      } catch (error) {
        setStaffActionId("");
        notify(error.message || "Could not update staff access");
      }
    };
    return (
      <>
      <Header title="Staff & access" />
      <main className="main-content">
        <PanelTitle
          eyebrow="YOUR PEOPLE"
          title="Staff & access"
          sub="A good service starts with a great team."
          right={
            <button className="primary-btn" onClick={() => setModal("staff")}>
              <Plus size={16} /> Invite team member
            </button>
          }
        />
        <div className="staff-list surface">
          {staffLoading ? (
            <div className="staff-state">Loading staff access…</div>
          ) : staffError ? (
            <div className="staff-state staff-state-error" role="alert">
              <span>{staffError}</span>
              <button className="outline-btn" onClick={() => setStaffRetry((attempt) => attempt + 1)}>
                Try again
              </button>
            </div>
          ) : staffUsers.length === 0 ? (
            <div className="staff-state">No team members are assigned to this branch yet.</div>
          ) : staffUsers.map((user) => {
            const initials = String(user.name || user.email)
              .split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
            const roleLabel = user.role === "admin" ? "Administrator" : user.role === "cashier" ? "Cashier" : "Kitchen staff";
            const isSelf = String(user._id) === String(signedInUser?.id);
            return (
              <div className="staff-row" key={user._id}>
                <span className="avatar">{initials}</span>
                <div className="staff-identity">
                  <b>{user.name}</b>
                  <small>{user.email}</small>
                </div>
                <span className="role-tag">{roleLabel}</span>
                <span className={`staff-active ${user.active ? "is-active" : "is-disabled"}`}>
                  <i />
                  {user.active ? "Active" : "Access removed"}
                </span>
                <div className="staff-action-wrap">
                  <button
                    className="icon-button"
                    aria-label={`Manage access for ${user.name}`}
                    aria-expanded={staffActionId === user._id}
                    onClick={() => setStaffActionId((current) => current === user._id ? "" : user._id)}
                  >
                    <MoreHorizontal />
                  </button>
                  {staffActionId === user._id && (
                    <div className="staff-action-menu">
                      <button
                        disabled={isSelf && user.active}
                        onClick={() => updateStaffAccess(user)}
                      >
                        {user.active ? "Remove access" : "Restore access"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div className="role-note surface">
          <Users />
          <div>
            <b>Role-based access</b>
            <p>
              Administrators manage the restaurant. Kitchen staff update order
              status. Cashiers access bills and payments.
            </p>
          </div>
        </div>
      </main>
    </>
    );
  };
  const saveBranchCurrency = async (event) => {
    const currency = event.target.value;
    const selectedCurrency = COUNTRY_CURRENCIES.find(
      (item) => item.code === currency,
    );
    if (!selectedCurrency) return;
    try {
      const response = await fetch(
        `/api/branches/${encodeURIComponent(branchKey)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionStorage.getItem("saffronToken") || ""}`,
          },
          body: JSON.stringify({
            currency,
            countryCode: selectedCurrency.countryCode,
          }),
        },
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Could not update branch currency");
      setBranches((current) =>
        current.map((branch) => (branch.key === data.key ? data : branch)),
      );
      setBranchCurrency(data.currency);
      setExchangeRate(data.exchangeRate || 1);
      setExchangeRateDate(data.exchangeRateDate || "");
      localStorage.setItem("saffronCurrency", data.currency);
      notify(`Branch currency updated to ${data.currency}`);
    } catch (error) {
      notify(error.message || "Could not update branch currency");
    }
  };
  const createBranch = async () => {
    const name = document.getElementById("branchName")?.value.trim();
    const selection = COUNTRY_CURRENCIES.find(
      (item) => item.code === document.getElementById("branchCurrency")?.value,
    );
    if (!name || !selection) {
      notify("Enter a branch name and choose its currency");
      return;
    }
    try {
      const response = await fetch("/api/branches", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionStorage.getItem("saffronToken") || ""}`,
        },
        body: JSON.stringify({
          name,
          countryCode: selection.countryCode,
          currency: selection.code,
          cloneFrom: branchKey,
        }),
      });
      const branch = await response.json();
      if (!response.ok)
        throw new Error(branch.error || "Could not create branch");
      setBranches((current) => [
        ...current.filter((item) => item.key !== branch.key),
        branch,
      ]);
      setModal("");
      setBranchKey(branch.key);
      localStorage.setItem("saffronBranch", branch.key);
      setBranchCurrency(branch.currency);
      localStorage.setItem("saffronCurrency", branch.currency);
      notify(
        `${branch.name} branch created with its own menu, tables, and currency`,
      );
    } catch (error) {
      notify(error.message || "Could not create branch");
    }
  };
  const SettingsPage = () => (
    <>
      <Header title="Settings" />
      <main className="main-content">
        <PanelTitle
          eyebrow="RESTAURANT PREFERENCES"
          title="Settings"
          sub="Make The Waterfall Restaurant feel like yours."
        />
        <div className="settings-card surface branch-settings-card">
          <div>
            <span className="eyebrow">MULTI-BRANCH SETUP</span>
            <h3>Branch location & currency</h3>
            <p>
              Each location keeps its own menu, tables, orders, and billing
              currency. Menu prices are converted from the base INR price using
              the latest available exchange rate.
            </p>
            <small className="exchange-rate-note">
              Rate: 1 INR ={" "}
              {exchangeRate.toLocaleString("en", {
                maximumSignificantDigits: 7,
              })}{" "}
              {branchCurrency}
              {exchangeRateDate ? ` · updated ${exchangeRateDate}` : ""}
            </small>
          </div>
          <div className="branch-settings-actions">
            <label>
              Country & currency
              <select value={branchCurrency} onChange={saveBranchCurrency}>
                {COUNTRY_CURRENCIES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.label} ({item.code})
                  </option>
                ))}
              </select>
            </label>
            <button className="primary-btn" onClick={() => setModal("branch")}>
              Add branch <Plus size={16} />
            </button>
          </div>
        </div>
        <div className="settings-card surface price-format-card">
          <div>
            <span className="eyebrow">MENU & BILLING</span>
            <h3>Price display</h3>
            <p>
              Choose how prices appear across the customer menu and staff
              screens.
            </p>
          </div>
          <label className="price-format-control">
            <span>Format</span>
            <select
              value={priceFormat}
              onChange={(event) => {
                const nextFormat = event.target.value;
                localStorage.setItem("saffronPriceFormat", nextFormat);
                setPriceFormat(nextFormat);
              }}
            >
              <option value="paise">₹1,250.00 · Show paise</option>
              <option value="rupees">₹1,250 · Whole rupees</option>
            </select>
          </label>
        </div>
        <div className="settings-card surface">
          <div>
            <span className="eyebrow">BILLING</span>
            <h3>Taxes & charges</h3>
            <p>GST rate applied automatically to all new orders.</p>
          </div>
          <label className="tax-input">
            <input type="number" value={gstRate} readOnly /> % GST
          </label>
        </div>
        <div className="settings-card surface">
          <div>
            <span className="eyebrow">KITCHEN</span>
            <h3>Order notifications</h3>
            <p>Keep the team informed when a new order arrives.</p>
          </div>
          <span className="service-pill">
            <i /> Enabled
          </span>
        </div>
        <div className="settings-card surface">
          <div>
            <span className="eyebrow">RESTAURANT</span>
            <h3>The Waterfall Restaurant</h3>
            <p>Indiranagar, Bengaluru · +91 80 4567 8900</p>
          </div>
          <button
            className="outline-btn"
            onClick={() => notify("Restaurant details saved")}
          >
            Edit details
          </button>
        </div>
      </main>
    </>
  );
  return (
    <div
      className={`admin-app ${location.pathname === "/kitchen" ? "kitchen-mode" : ""}`}
    >
      <Suspense fallback={null}>
        <PortalAtmosphere />
      </Suspense>
      {location.pathname !== "/kitchen" && <Sidebar />}
      {drawer && <div className="nav-scrim" onClick={() => setDrawer(false)} />}
      <div className="app-main">
        {page === "overview" ? (
          <Dashboard />
        ) : page === "orders" ? (
          <OrdersPage />
        ) : page === "billing" ? (
          <Billing />
        ) : page === "menu" ? (
          <MenuAdmin />
        ) : page === "categories" ? (
          <CategoriesPage />
        ) : page === "reports" ? (
          <ReportsPage />
        ) : page === "tables" ? (
          <Tables />
        ) : page === "staff" ? (
          <Staff />
        ) : (
          <SettingsPage />
        )}
      </div>
      {toast && (
        <div className="toast">
          <Check size={16} />
          {toast}
        </div>
      )}
      {modal === "branch" && (
        <div className="modal-backdrop" onClick={() => setModal("")}>
          <div
            className="edit-modal branch-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <span className="eyebrow">GROW YOUR RESTAURANT</span>
                <h2>Add a branch</h2>
              </div>
              <button className="icon-button" onClick={() => setModal("")}>
                <X />
              </button>
            </div>
            <p className="modal-helper">
              We’ll copy the selected branch’s menu and table setup. The new
              location gets independent QR codes, orders, and billing.
            </p>
            <label>
              Branch name
              <input
                id="branchName"
                maxLength={80}
                placeholder="e.g. The Waterfall Restaurant · Dubai"
              />
            </label>
            <label>
              Country & currency
              <select id="branchCurrency" defaultValue="USD">
                {COUNTRY_CURRENCIES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.label} ({item.code})
                  </option>
                ))}
              </select>
            </label>
            <button className="primary-btn full" onClick={createBranch}>
              Create branch <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}
      {modal === "category" && (
        <div className="modal-backdrop" onClick={() => setModal("")}>
          <div className="edit-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <span className="eyebrow">MENU ORGANIZATION</span>
                <h2>Add category</h2>
              </div>
              <button className="icon-button" onClick={() => setModal("")}>
                <X />
              </button>
            </div>
            <label>
              Category name
              <input
                id="categoryName"
                maxLength={40}
                placeholder="e.g. Biryani"
              />
            </label>
            <button
              className="primary-btn full"
              onClick={async () => {
                const name = document
                  .getElementById("categoryName")
                  .value.trim();
                if (!name) {
                  notify("Enter a category name");
                  return;
                }
                try {
                  const r = await staffRequest("/api/categories", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name }),
                  });
                  const d = await r.json();
                  if (!r.ok) throw Error(d.error || "Could not add category");
                  setCategoryList((p) => [...p, d]);
                  setModal("");
                  notify("Category added");
                } catch (e) {
                  notify(e.message || "Could not add category");
                }
              }}
            >
              Add category
            </button>
          </div>
        </div>
      )}
      {modal === "item" && (
        <div className="modal-backdrop" onClick={() => setModal("")}>
          <div className="edit-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <span className="eyebrow">MENU MANAGEMENT</span>
                <h2>{selected ? "Edit menu item" : "Add menu item"}</h2>
              </div>
              <button className="icon-button" onClick={() => setModal("")}>
                <X />
              </button>
            </div>
            <label>
              Item name
              <input
                id="iname"
                defaultValue={selected?.name || ""}
                placeholder="e.g. Saffron Dum Biryani"
              />
            </label>
            <label>
              Description
              <input
                id="idesc"
                defaultValue={selected?.description || ""}
                placeholder="A short, delicious description"
              />
            </label>
            <div className="form-split">
              <label>
                Price ({branchCurrency})
                <input
                  id="iprice"
                  type="number"
                  min="0"
                  step={1 / 10 ** minorDigits(branchCurrency)}
                  defaultValue={
                    selected
                      ? selected.price / 10 ** minorDigits(branchCurrency)
                      : ""
                  }
                  placeholder="385"
                />
              </label>
              <label>
                Category
                <select id="icat" defaultValue={selected?.category || "Mains"}>
                  {categories
                    .filter((c) => c !== "All")
                    .map((c) => (
                      <option>{c}</option>
                    ))}
                </select>
              </label>
            </div>
            <label className="check-label">
              <input
                id="iveg"
                type="checkbox"
                defaultChecked={selected?.veg ?? true}
              />{" "}
              Vegetarian
            </label>
            <button
              className="primary-btn full"
              onClick={async () => {
                let n = document.getElementById("iname").value;
                if (!n) {
                  notify("Please enter an item name");
                  return;
                }
                let it = {
                  name: n,
                  description: document.getElementById("idesc").value,
                  price: Math.round(
                    Number(document.getElementById("iprice").value) *
                      10 ** minorDigits(branchCurrency),
                  ),
                  category: document.getElementById("icat").value,
                  veg: document.getElementById("iveg").checked,
                  available: true,
                };
                try {
                  const r = await staffRequest(
                    selected ? `/api/menu/${selected._id}` : "/api/menu",
                    {
                      method: selected ? "PATCH" : "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify(it),
                    },
                  );
                  const d = await r.json();
                  if (!r.ok)
                    throw new Error(d.error || "Could not save menu item");
                  it = d;
                } catch (e) {
                  notify(e.message || "Could not save menu item");
                  return;
                }
                setMenu((p) =>
                  selected
                    ? p.map((x) =>
                        x._id === selected._id ? { ...x, ...it } : x,
                      )
                    : [...p, it],
                );
                setModal("");
                notify(selected ? "Menu item updated" : "Menu item added");
              }}
            >
              {selected ? "Save changes" : "Add to menu"}
            </button>
          </div>
        </div>
      )}
      {modal === "table" && (
        <div className="modal-backdrop" onClick={() => setModal("")}>
          <div className="edit-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <span className="eyebrow">DINING ROOM</span>
                <h2>Add a table</h2>
              </div>
              <button className="icon-button" onClick={() => setModal("")}>
                <X />
              </button>
            </div>
            <label>
              Table number
              <input id="newtable" placeholder="e.g. T09" />
            </label>
            <p className="modal-helper">
              A unique QR code will be created for this table.
            </p>
            <button
              className="primary-btn full"
              onClick={async () => {
                let t = document.getElementById("newtable").value.toUpperCase();
                if (!t) {
                  notify("Enter a table number");
                  return;
                }
                try {
                  const r = await staffRequest("/api/tables", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ number: t }),
                  });
                  const d = await r.json();
                  if (!r.ok)
                    throw new Error(d.error || "Could not create table");
                  setTableList((p) => [...p, d]);
                  setModal("");
                  notify(`${t} is ready to set up`);
                } catch (e) {
                  notify(e.message || "Could not create table");
                }
              }}
            >
              Create table
            </button>
          </div>
        </div>
      )}
      {modal === "staff" && (
        <div className="modal-backdrop" onClick={() => setModal("")}>
          <div className="edit-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <span className="eyebrow">YOUR PEOPLE</span>
                <h2>Invite team member</h2>
              </div>
              <button className="icon-button" onClick={() => setModal("")}>
                <X />
              </button>
            </div>
            <label>
              Name
              <input placeholder="Full name" />
            </label>
            <label>
              Email
              <input placeholder="name@restaurant.com" />
            </label>
            <label>
              Role
              <select>
                <option>Kitchen staff</option>
                <option>Cashier</option>
                <option>Administrator</option>
              </select>
            </label>
            <button
              className="primary-btn full"
              onClick={() => {
                setModal("");
                notify("Invite is ready to send");
              }}
            >
              Send invite
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
