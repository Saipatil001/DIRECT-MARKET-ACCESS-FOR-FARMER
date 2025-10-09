// --- GLOBAL STATE & UX TOOLS ---
const API_KEY = "";
const API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent";

const api = axios.create({
  baseURL: "http://127.0.0.1:5000/api", // Replace with your backend
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: false, // if you use cookies for auth
});

let products = [];
let cart = {};
let currentUserRole = null;
let currentUserName = null;

/**
 * Custom alert replacement (Notification Toast)
 */
function showNotification(message, isError = false) {
  const toast = document.getElementById("notification-toast");
  toast.textContent = message;
  toast.style.backgroundColor = isError ? "#d32f2f" : "var(--primary-green)";

  toast.classList.add("show");
  toast.style.display = "block";

  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => (toast.style.display = "none"), 500);
  }, 5000);
}

/**
 * Retries fetch request with exponential backoff for Gemini API calls.
 */
async function callGeminiApi(payload, retries = 3, delay = 1000) {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(`${API_URL}?key=${API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        if (response.status === 429 && i < retries - 1) {
          await new Promise((resolve) => setTimeout(resolve, delay));
          delay *= 2;
          continue;
        }
        throw new Error(`API request failed with status: ${response.status}`);
      }

      const result = await response.json();
      const text =
        result.candidates?.[0]?.content?.parts?.[0]?.text ||
        "No response generated.";
      return { text };
    } catch (error) {
      console.error("Error in callGeminiApi:", error);
      if (i === retries - 1)
        throw new Error(
          "Failed to connect to Gemini API after multiple retries."
        );
      await new Promise((resolve) => setTimeout(resolve, delay));
      delay *= 2;
    }
  }
}

// --- GEMINI FEATURES (UNCHANGED) ---

async function generateDescription() {
  const name = document.getElementById("productName").value;
  const category = document.getElementById("productCategory").value;
  const features = document.getElementById("productFeatures").value;
  const spinner = document.getElementById("loading-spinner");

  if (!name || !category) {
    showNotification("Please fill in Product Name and Category first.", true);
    return;
  }

  spinner.style.display = "block";

  const systemPrompt =
    "You are a professional digital marketing copywriter specializing in organic Indian farm produce. Generate a concise, engaging, and trustworthy product description (max 60 words). Focus on quality, freshness, and farmer-direct benefits. Use Hindi vocabulary sparingly for authenticity if appropriate.";

  const userQuery = `Product: ${name}. Category: ${category}. Existing Features/Notes: ${
    features || "None."
  }`;

  const payload = {
    contents: [{ parts: [{ text: userQuery }] }],
    systemInstruction: { parts: [{ text: systemPrompt }] },
  };

  try {
    const { text } = await callGeminiApi(payload);
    document.getElementById("productFeatures").value = text.trim();
    showNotification("✨ AI description generated successfully!", false);
  } catch (error) {
    showNotification("Error generating description. Please try again.", true);
  } finally {
    spinner.style.display = "none";
  }
}

async function showRecipeIdea(productName, features) {
  if (!currentUserRole) {
    showNotification("Please log in to use AI features.", true);
    return;
  }

  const spinner = document.getElementById("loading-spinner");
  spinner.style.display = "block";

  const systemPrompt = `You are a creative Indian cuisine expert. Provide a single, quick and unique recipe idea (max 70 words) for the fresh product provided. Make it healthy and appealing.`;

  const userQuery = `Product: ${productName}. Key features: ${features}. Give me a quick recipe or usage idea.`;

  const payload = {
    contents: [{ parts: [{ text: userQuery }] }],
    systemInstruction: { parts: [{ text: systemPrompt }] },
    tools: [{ google_search: {} }], // Enable search grounding
  };

  try {
    const { text } = await callGeminiApi(payload);
    showNotification(`✨ Recipe Idea for ${productName}: ${text}`, false);
  } catch (error) {
    showNotification("Error fetching recipe idea. Please try again.", true);
  } finally {
    spinner.style.display = "none";
  }
}

// --- DATA (UNCHANGED) ---
const defaultProducts = [
  {
    id: 1,
    name: "Organic Tomatoes",
    category: "vegetables",
    price: 35.0,
    features:
      "Red, juicy, organic farm tomatoes. Locally sourced and hand-picked.",
    image:
      "https://images.unsplash.com/photo-1548083812-7dc280d92758?fit=crop&w=400&q=80",
  },
  {
    id: 2,
    name: "Alphonso Mangoes (Set of 6)",
    category: "fruits",
    price: 550.0,
    features:
      "Premium quality, sweet and aromatic. Direct from Ratnagiri farms.",
    image:
      "https://images.unsplash.com/photo-1545624176-79132145e6fe?fit=crop&w=400&q=80",
  },
  {
    id: 3,
    name: "Superfine Basmati Rice (5kg)",
    category: "grain",
    price: 450.0,
    features:
      "Long grain, aromatic basmati rice. Aged for a year for the best flavor.",
    image:
      "https://images.unsplash.com/photo-1616790934983-0be96a090e3d?fit=crop&w=400&q=80",
  },
  {
    id: 4,
    name: "Fresh Spinach (Palak)",
    category: "vegetables",
    price: 25.0,
    features: "Green, tender, pesticide-free spinach leaves.",
    image:
      "https://images.unsplash.com/photo-1594950669865-c49b49b6b9e2?fit=crop&w=400&q=80",
  },
  {
    id: 5,
    name: "Red Onions (1kg)",
    category: "vegetables",
    price: 40.0,
    features: "Firm, pungent, perfect for curries and salads.",
    image:
      "https://images.unsplash.com/photo-1582280226343-7f2a1b9d4f07?fit=crop&w=400&q=80",
  },
  {
    id: 6,
    name: "Cauliflower (Gobi)",
    category: "vegetables",
    price: 60.0,
    features:
      "Large white heads, freshly harvested, ideal for dry preparations.",
    image:
      "https://images.unsplash.com/photo-1583626773216-56f71d50c777?fit=crop&w=400&q=80",
  },
  {
    id: 7,
    name: "Sweet Bananas (Dozen)",
    category: "fruits",
    price: 80.0,
    features: "Naturally sweet and energy-rich Cavendish bananas.",
    image:
      "https://images.unsplash.com/photo-1528657685088-3486b72a4481?fit=crop&w=400&q=80",
  },
  {
    id: 8,
    name: "Carrots (Gajar)",
    category: "vegetables",
    price: 50.0,
    features: "Fresh, crunchy orange carrots, great for salads or halwa.",
    image:
      "https://images.unsplash.com/photo-1579737973950-e74f1778c187?fit=crop&w=400&q=80",
  },
  {
    id: 9,
    name: "Potatoes (Aloo)",
    category: "vegetables",
    price: 30.0,
    features: "Premium quality white potatoes, versatile for all cooking.",
    image:
      "https://images.unsplash.com/photo-1587524040997-75079a099a61?fit=crop&w=400&q=80",
  },
];

// Mock Market Data for Farmer/Customer Dashboard
const mockMarketData = [
  { commodity: "Tomatoes", price: 42.5, change: 1.5, trend: "up" },
  { commodity: "Potatoes", price: 32.0, change: -0.75, trend: "down" },
  { commodity: "Spinach", price: 28.0, change: 0.0, trend: "none" },
  { commodity: "Mangoes", price: 600.0, change: 20.0, trend: "up" },
];
const mockMarketUpdates = [
  "10:30 AM: High demand for leafy greens in metropolitan areas.",
  "11:15 AM: Heavy rains expected in South region, delaying road transport.",
  "01:00 PM: Government subsidy announced for small-scale irrigation equipment.",
  "02:00 PM: Onion futures show slight decline due to increased local supply.",
];

// --- CORE INITIALIZATION ---
window.onload = function () {
  document.getElementById("splash-page").style.display = "flex";
  setLanguage(localStorage.getItem("preferredLanguage") || "en");
  products = defaultProducts.slice();

  // Set initial state based on storage
  const savedRole = localStorage.getItem("lastLoggedInRole");
  const savedName = localStorage.getItem("lastLoggedInName");

  if (savedRole && savedName) {
    currentUserRole = savedRole;
    currentUserName = savedName;
    updateAuthUI();
    showNotification(`Welcome back, ${currentUserName}!`);
    if (currentUserRole === "customer") {
      showSection("customer-section");
    } else if (currentUserRole === "farmer") {
      showSection("farmer-dashboard-section");
    } else {
      showHome();
    }
  } else {
    showHome();
    updateAuthUI();
  }
};

/**
 * Loads market and inventory data for the Farmer Dashboard and Customer Insights panel.
 */
function loadMarketData() {
  const tableBody = document.getElementById("market-data-table");
  const updatesListFarmer = document.getElementById("market-updates-list");
  const updatesListCustomer = document.getElementById("customer-updates-list");

  if (tableBody) tableBody.innerHTML = "";
  if (updatesListFarmer) updatesListFarmer.innerHTML = "";
  if (updatesListCustomer) updatesListCustomer.innerHTML = "";

  // 1. Populate Market Price Table (Farmer Only)
  if (tableBody) {
    mockMarketData.forEach((data) => {
      const trendClass =
        data.trend === "up"
          ? "price-up"
          : data.trend === "down"
          ? "price-down"
          : "";
      const trendSymbol =
        data.trend === "up" ? "▲" : data.trend === "down" ? "▼" : "—";

      const row = `
                        <tr>
                            <td>${data.commodity}</td>
                            <td>₹${data.price.toFixed(2)}</td>
                            <td class="${trendClass}">${trendSymbol} ₹${Math.abs(
        data.change
      ).toFixed(2)}</td>
                        </tr>
                    `;
      tableBody.insertAdjacentHTML("beforeend", row);
    });
  }

  // 2. Populate Market Updates List (Both Farmer & Customer)
  mockMarketUpdates.forEach((update) => {
    const item = `<li><small class="text-muted">${
      update.split(":")[0]
    }:</small> ${update.split(":")[1]}</li>`;
    if (updatesListFarmer)
      updatesListFarmer.insertAdjacentHTML("beforeend", item);
    if (updatesListCustomer)
      updatesListCustomer.insertAdjacentHTML("beforeend", item);
  });

  // 3. Populate Inventory Summary (Farmer Only)
  loadInventorySummary();
}

/**
 * Calculates and displays product count by category for the Farmer Dashboard (NEW).
 */
function loadInventorySummary() {
  const summaryList = document.getElementById("inventory-summary-list");
  if (!summaryList) return;

  summaryList.innerHTML = "";
  const categoryCounts = products.reduce((acc, p) => {
    const category = p.category.charAt(0).toUpperCase() + p.category.slice(1);
    acc[category] = (acc[category] || 0) + 1;
    return acc;
  }, {});

  Object.entries(categoryCounts).forEach(([category, count]) => {
    const item = `
                    <li class="inventory-list-item">
                        <span>${category}</span>
                        <span class="badge rounded-pill bg-success">${count} Products</span>
                    </li>
                `;
    summaryList.insertAdjacentHTML("beforeend", item);
  });

  if (Object.keys(categoryCounts).length === 0) {
    summaryList.innerHTML =
      '<li class="text-muted text-center py-2">No products currently listed.</li>';
  }
}

function updateAuthUI() {
  const authDiv = document.getElementById("auth-buttons");
  const homeAuthDiv = document.getElementById("home-auth-container");
  authDiv.innerHTML = "";
  homeAuthDiv.innerHTML = "";

  if (currentUserRole) {
    const roleDisplay =
      currentUserRole.charAt(0).toUpperCase() + currentUserRole.slice(1);

    // Navigation Bar Auth Buttons
    authDiv.innerHTML = `
                    <span class="text-muted me-3 d-none d-lg-block">Hello, ${currentUserName} (${roleDisplay})</span>
                    <button class="btn btn-warning text-dark me-2" onclick="showBankDetails()">Bank Details</button>
                    <button class="btn btn-outline-danger" onclick="logout()">Logout</button>
                `;

    // Home Carousel Auth Buttons
    homeAuthDiv.innerHTML = `
                    <div class="text-white fw-bold p-3 rounded-3" style="background: rgba(0,0,0,0.5);">
                        Welcome back, ${currentUserName} (${roleDisplay})! 
                        <br/>
                        <button class="btn btn-sm btn-light mt-2" onclick="${
                          currentUserRole === "farmer"
                            ? "showFarmerDashboard()"
                            : "showCustomerSection()"
                        }">Go to Dashboard</button>
                    </div>
                `;
  } else {
    authDiv.innerHTML = `
                    <button id="btn-login" class="btn btn-auth me-2" onclick="showLogin()">Login</button>
                    <button id="btn-register" class="btn btn-auth" onclick="showRegister()">Register</button>
                `;
    homeAuthDiv.innerHTML = `
                    <button id="btn-login-home" class="btn btn-auth me-2" onclick="showLogin()">Login</button>
                    <button id="btn-register-home" class="btn btn-auth" onclick="showRegister()">Register</button>
                `;
  }
}

function logout() {
  currentUserRole = null;
  currentUserName = null;
  localStorage.removeItem("lastLoggedInRole");
  localStorage.removeItem("lastLoggedInName");
  localStorage.removeItem("bankDetails");
  updateAuthUI();
  showNotification("👋 You have been successfully logged out.", false);
  showHome();
}

// --- MULTILINGUAL DATA & FUNCTION (UNCHANGED) ---
const languageData = {
  en: {
    "choose-language": "Choose Your Language",
    "about-title": "About Us",
    "about-text":
      "FarmDirect is a cutting-edge digital marketplace established in 2023 with the mission of empowering Indian farmers. We eliminate intermediaries, ensuring 100% fair market value reaches the producer while providing consumers with the freshest produce. Our focus is on transparency, quality assurance, and sustainable supply chains.",
    "services-title": "Our Services",
    "services-text-1":
      "Connect directly with buyers and sellers, ensuring better prices for produce and eliminating supply chain waste.",
    "services-text-2":
      "Comprehensive logistics and cold-chain assistance to ensure timely delivery of perishable goods from farm to doorstep.",
    "services-text-3":
      "Secure, fast, and transparent digital payment systems for hassle-free transactions, powered by verified bank details.",
    "projects-title": "Our Projects",
    "projects-text":
      'FarmDirect is committed to innovation in agriculture. Our key ongoing projects include: AgriTech Integration (using AI for yield prediction), Smart Irrigation Pilots (reducing water consumption by 30%), and the "Green Delivery" program, which focuses on eco-friendly, direct farm-to-home logistics.',
    "contact-title": "Contact Us",
    "contact-text":
      "For support, partnerships, or general inquiries, please reach out to our team.<br>Email: support@farmdirect.com | Phone: +91 98765 43210<br>Head Office: 14, Agrarian Business Park, Mumbai, India.",
    "register-title": "Register",
    "label-name": "Name",
    "label-number": "Phone Number",
    "label-email": "Email",
    "label-role": "Select Role",
    "option-farmer": "Farmer",
    "option-customer": "Customer",
    "label-password": "Create Password",
    "login-title": "Login",
    "username-label": "Registered Name",
    "password-label": "Password",
    "error-message": "Invalid Credentials",
  },
  mr: {
    "choose-language": "आपली भाषा निवडा",
    "about-title": "आमच्याबद्दल",
    "about-text":
      "FarmDirect हे एक अत्याधुनिक डिजिटल मार्केटप्लेस आहे ज्याची स्थापना २०२३ मध्ये भारतीय शेतकऱ्यांना सक्षम बनवण्याच्या उद्देशाने करण्यात आली. आम्ही मध्यस्थांना काढून टाकतो, ज्यामुळे उत्पादकांना १००% योग्य बाजारमूल्य मिळते आणि ग्राहकांना ताजे उत्पादन मिळते. आमचा भर पारदर्शकता, गुणवत्ता आणि शाश्वत पुरवठा साखळीवर आहे.",
    "services-title": "आमच्या सेवा",
    "services-text-1":
      "खरेदीदार आणि विक्रेत्यांशी थेट कनेक्ट व्हा, उत्पादनांसाठी चांगला भाव मिळवा आणि पुरवठा साखळीतील नुकसान टाळा.",
    "services-text-2":
      "शेत ते घरापर्यंत मालाची वेळेवर वितरण सुनिश्चित करण्यासाठी सर्वसमावेशक लॉजिस्टिक्स आणि कोल्ड-चेन समर्थन.",
    "services-text-3":
      "सत्यापित बँक तपशीलांद्वारे चालवल्या जाणाऱ्या त्रास-मुक्त व्यवहारांसाठी सुरक्षित, जलद आणि पारदर्शक डिजिटल पेमेंट प्रणाली.",
    "projects-title": "आमचे प्रकल्प",
    "projects-text":
      'FarmDirect कृषी क्षेत्रात नवनवीन प्रयोग करण्यास कटिबद्ध आहे. आमच्या प्रमुख चालू प्रकल्पांमध्ये: एग्रीटेक इंटिग्रेशन (उत्पन्नाच्या अंदाजासाठी AI चा वापर), स्मार्ट सिंचन पायलट (पाण्याचा वापर ३०% कमी करणे), आणि "ग्रीन डिलिव्हरी" कार्यक्रम, जो पर्यावरणास अनुकूल, थेट शेत-ते-घर लॉजिस्टिक्सवर लक्ष केंद्रित करतो.',
    "contact-title": "संपर्क करा",
    "contact-text":
      "समर्थन, भागीदारी किंवा सामान्य चौकशीसाठी, कृपया आमच्या टीमशी संपर्क साधा.<br>ई-मेल: support@farmdirect.com | फोन: +91 98765 43210<br>मुख्य कार्यालय: १४, कृषी व्यवसाय पार्क, मुंबई, भारत.",
    "register-title": "नोंदणी",
    "label-name": "नाव",
    "label-number": "फोन नंबर",
    "label-email": "ई-मेल",
    "label-role": "भूमिका निवडा",
    "option-farmer": "शेतकरी",
    "option-customer": "ग्राहक",
    "label-password": "पासवर्ड तयार करा",
    "login-title": "लॉगिन",
    "username-label": "नोंदणीकृत नाव",
    "password-label": "पासवर्ड",
    "error-message": "अवैध माहिती",
  },
  hi: {
    "choose-language": "अपनी भाषा चुनें",
    "about-title": "हमारे बारे में",
    "about-text":
      "फार्मडायरेक्ट एक अत्याधुनिक डिजिटल मार्केटप्लेस है जिसकी स्थापना 2023 में भारतीय किसानों को सशक्त बनाने के मिशन के साथ की गई थी। हम बिचौलियों को हटाते हैं, जिससे यह सुनिश्चित होता है कि उत्पादकों को 100% उचित बाजार मूल्य मिले और उपभोक्ताओं को सबसे ताज़ा उपज मिले। हमारा ध्यान पारदर्शिता, गुणवत्ता आश्वासन और टिकाऊ आपूर्ति श्रृंखलाओं पर है।",
    "services-title": "हमारी सेवाएँ",
    "services-text-1":
      "खरीदारों और विक्रेताओं से सीधे जुड़ें, जिससे उपज के लिए बेहतर मूल्य सुनिश्चित हों और आपूर्ति श्रृंखला में बर्बादी कम हो।",
    "services-text-2":
      "खेत से घर तक खराब होने वाले माल की समय पर डिलीवरी सुनिश्चित करने के लिए व्यापक रसद और कोल्ड-चेन सहायता।",
    "services-text-3":
      "परेशानी मुक्त लेनदेन के लिए सुरक्षित, तेज और पारदर्शी डिजिटल भुगतान प्रणाली, जो सत्यापित बैंक विवरणों द्वारा संचालित है।",
    "projects-title": "हमारे प्रोजेक्ट्स",
    "projects-text":
      'फार्मडायरेक्ट कृषि में नवाचार के लिए प्रतिबद्ध है। हमारे प्रमुख चल रहे प्रोजेक्ट्स में शामिल हैं: एग्रीटेक इंटीग्रेशन (उपज भविष्यवाणी के लिए एआई का उपयोग), स्मार्ट इरिगेशन पायलट (पानी की खपत को 30% तक कम करना), और "ग्रीन डिलीवरी" कार्यक्रम, जो पर्यावरण-अनुकूल, सीधे फार्म-टू-होम लॉजिस्टिक्स पर केंद्रित है।',
    "contact-title": "संपर्क करें",
    "contact-text":
      "समर्थन, साझेदारी, या सामान्य पूछताछ के लिए, कृपया हमारी टीम से संपर्क करें।<br>ईमेल: support@farmdirect.com | फोन: +91 98765 43210<br>मुख्य कार्यालय: 14, एग्रेरियन बिजनेस पार्क, मुंबई, भारत।",
    "register-title": "रजिस्ट्रेशन",
    "label-name": "नाम",
    "label-number": "फोन नंबर",
    "label-email": "ईमेल",
    "label-role": "भूमिका चुनें",
    "option-farmer": "किसान",
    "option-customer": "ग्राहक",
    "label-password": "पासवर्ड बनाएं",
    "login-title": "लॉगिन",
    "username-label": "रजिस्टर्ड नाम",
    "password-label": "पासवर्ड",
    "error-message": "गलत जानकारी",
  },
};

function setLanguage(lang, event) {
  localStorage.setItem("preferredLanguage", lang);
  const dict = languageData[lang] || languageData["en"];

  Object.entries(dict).forEach(([id, text]) => {
    const el = document.getElementById(id);
    if (el) {
      if (el.tagName === "OPTION") el.text = text;
      else el.innerHTML = text; // Use innerHTML for text that contains <br> tags
    }
  });

  if (dict["services-text-1"])
    document.getElementById("services-text-1").innerText =
      dict["services-text-1"];
  if (dict["services-text-2"])
    document.getElementById("services-text-2").innerText =
      dict["services-text-2"];
  if (dict["services-text-3"])
    document.getElementById("services-text-3").innerText =
      dict["services-text-3"];

  document
    .querySelectorAll(".btn-lang")
    .forEach((btn) => btn.classList.remove("active"));
  if (event && event.target) event.target.classList.add("active");
  else {
    document.querySelectorAll(".btn-lang").forEach((btn) => {
      const btnLang = btn.textContent.toLowerCase().includes("english")
        ? "en"
        : btn.textContent.includes("मराठी")
        ? "mr"
        : btn.textContent.includes("हिन्दी")
        ? "hi"
        : "";
      if (btnLang === lang) {
        btn.classList.add("active");
      }
    });
  }
}

// --- NAVIGATION & FLOW ---
function hideSplash() {
  document.getElementById("splash-page").style.display = "none";
  document.getElementById("home-section").style.display = "block";
  setLanguage(localStorage.getItem("preferredLanguage") || "en");
}

function showSection(id) {
  [
    "home-section",
    "register-section",
    "login-section",
    "product-section",
    "customer-section",
    "farmer-dashboard-section",
    "bank-details-section",
  ].forEach((s) => {
    const el = document.getElementById(s);
    if (el) el.style.display = s === id ? "block" : "none";
  });
  hideCartPanel();
}

function showHome() {
  showSection("home-section");
  updateAuthUI();
}
function showRegister() {
  showSection("register-section");
}
function showLogin() {
  showSection("login-section");
}
function showProductForm() {
  showSection("product-section");
}
function showCustomerSection() {
  showSection("customer-section");
  loadMarketData();
  renderProducts();
} // Load market data for customer insights

function showFarmerDashboard() {
  showSection("farmer-dashboard-section");
  loadMarketData();
}

// --- AUTH LOGIC ---
document.getElementById("registerForm").onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target;
  if (!form.checkValidity()) {
    form.classList.add("was-validated");
    return;
  }

  const name = document.getElementById("name").value;
  const password = document.getElementById("register-password").value;
  const role = document.getElementById("role").value;
  const number = document.getElementById("number").value;
  const email = document.getElementById("email").value;

  const payload = { name, password, role, number, email };
  console.log(payload);

  try {
    await api.post("/auth/register", payload);
    showNotification("✅ Registration successful! Please log in.", false);
    form.classList.remove("was-validated");
    showLogin();
  } catch (err) {
    console.error(err);
    showNotification("🛑 Registration failed. Try again.", true);
  }
};

document.getElementById("loginForm").onsubmit = async (e) => {
  e.preventDefault();

  const payload = {
    email: document.getElementById("username").value,
    password: document.getElementById("login-password").value,
  };

  try {
    const res = await api.post("/auth/login", payload);
    const { name, role } = res.data; // assuming backend returns {name, role}

    currentUserName = name;
    currentUserRole = role;

    localStorage.setItem("lastLoggedInName", name);
    localStorage.setItem("lastLoggedInRole", role);

    showNotification(`✅ Welcome back, ${name}!`, false);
    updateAuthUI();

    if (role === "farmer") showFarmerDashboard();
    else if (role === "customer") showCustomerSection();
  } catch (err) {
    console.error(err);
    document.getElementById("error-message").style.display = "block";
    showNotification("🛑 Invalid Credentials", true);
  }
};

// --- BANK DETAILS LOGIC ---

function showBankDetails() {
  if (!currentUserRole) {
    showNotification("Please log in to manage bank details.", true);
    showLogin();
    return;
  }
  showSection("bank-details-section");
  const savedDetails = JSON.parse(localStorage.getItem("bankDetails"));
  const infoText = document.getElementById("bank-details-info");
  const form = document.getElementById("bankDetailsForm");

  if (currentUserRole === "customer") {
    infoText.textContent =
      "Please enter your bank details for seamless digital payments during checkout.";
  } else {
    infoText.textContent =
      "Please enter your bank details to receive payments for your sold products.";
  }

  if (savedDetails) {
    document.getElementById("accountHolderName").value = savedDetails.name;
    document.getElementById("accountNumber").value = savedDetails.number;
    document.getElementById("ifscCode").value = savedDetails.ifsc;
    form.classList.add("was-validated");
  } else {
    form.reset();
    form.classList.remove("was-validated");
  }
}

document.getElementById("bankDetailsForm").onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target;
  if (!form.checkValidity()) {
    form.classList.add("was-validated");
    return;
  }

  const details = {
    name: document.getElementById("accountHolderName").value,
    number: document.getElementById("accountNumber").value,
    ifsc: document.getElementById("ifscCode").value,
    email: document.getElementById("email").value,
  };

  try {
    await api.post("/bank/bank-details", details);
    showNotification("✅ Bank Details saved successfully!", false);
    if (currentUserRole === "customer") showCustomerSection();
    else showFarmerDashboard();
  } catch (err) {
    console.error(err);
    showNotification("🛑 Failed to save bank details.", true);
  }
};

// --- PRODUCT & CART LOGIC ---

// Product submission handlers (UNCHANGED)
document.getElementById("productImage").onchange = function () {
  const file = this.files[0];
  const preview = document.getElementById("previewImage");
  if (file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      preview.src = e.target.result;
      preview.style.display = "block";
    };
    reader.readAsDataURL(file);
  } else {
    preview.src = "";
    preview.style.display = "none";
  }
};

document.getElementById("productForm").onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target;
  if (!form.checkValidity()) {
    form.classList.add("was-validated");
    return;
  }

   const formData = {
    name: document.getElementById("productName").value,
    category: document.getElementById("productCategory").value,
    quantity: document.getElementById("productQuantity").value,
    price: document.getElementById("productPrice").value,
    features: document.getElementById("productFeatures").value,
    // image: '',
  }


  try {
    await api.post("/products", formData);
    showNotification("✅ Product submitted successfully!", false);
    form.reset();
    form.classList.remove("was-validated");
    document.getElementById("previewImage").style.display = "none";
  } catch (err) {
    console.error(err);
    showNotification("🛑 Failed to submit product.", true);
  }
};

/**
 * Sorting logic
 */
function sortProducts(list) {
  const sortBy = document.getElementById("sort-filter").value;
  const [key, order] = sortBy.split("_");

  list.sort((a, b) => {
    let valA = a[key];
    let valB = b[key];

    if (key === "name") {
      if (order === "asc") return valA.localeCompare(valB);
      if (order === "desc") return valB.localeCompare(valA);
    } else if (key === "price") {
      if (order === "asc") return valA - valB;
      if (order === "desc") return valB - valA;
    }
    return 0;
  });
  return list;
}

/**
 * Filter and Sort Products
 */
function filterProducts() {
  const searchTerm = document
    .getElementById("search-input")
    .value.toLowerCase();
  const categoryFilter = document.getElementById("category-filter").value;

  let filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm) ||
      p.features.toLowerCase().includes(searchTerm);
    const matchesCategory =
      categoryFilter === "all" || p.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  // Apply sorting
  filteredProducts = sortProducts(filteredProducts);

  renderProducts(filteredProducts);
}

// Initial render function updated to take filtered list
/**
 * Initial render function updated to take filtered list
 */
function renderProducts(list = products) {
  api.get("/products")
    .then((res) => {
      products = res.data; // Update global products with API data
      console.log(res.data);

      // Apply filtering
      const searchTerm = document.getElementById("search-input").value.toLowerCase();
      const categoryFilter = document.getElementById("category-filter").value;

      let filteredProducts = products.filter((p) => {
        const matchesSearch =
          p.name.toLowerCase().includes(searchTerm) ||
          p.features.toLowerCase().includes(searchTerm);
        const matchesCategory =
          categoryFilter === "all" || p.category === categoryFilter;
        return matchesSearch && matchesCategory;
      });

      // Apply sorting
      filteredProducts = sortProducts(filteredProducts);

      const container = document.getElementById("products-list");
      container.innerHTML = "";

      if (filteredProducts.length === 0) {
        container.innerHTML =
          '<div class="col-12 text-center py-5"><p class="lead text-muted">No products found matching your search criteria.</p></div>';
        return;
      }

      filteredProducts.forEach((p) => {
        const card = document.createElement("div");
        card.className = "col-md-6 col-lg-4";

        const escapedFeatures = p.features
          .replace(/'/g, "\\'")
          .replace(/"/g, '\\"');

        card.innerHTML = `
          <div class="card h-100">
            <img src="${
              p.image || 'https://placehold.co/400x200/9ccc65/ffffff?text=Farm+Produce'
            }" class="card-img-top" alt="${p.name}" style="height:200px;object-fit:cover;">
            <div class="card-body d-flex flex-column">
              <h5 class="card-title">${p.name}</h5>
              <p class="card-text text-muted mb-1"><small>Category: <strong>${
                p.category.charAt(0).toUpperCase() + p.category.slice(1)
              }</strong></small></p>
              <p class="card-text flex-grow-1">${p.features}</p>
              <!-- AI Recipe Button -->
              <button class="btn btn-sm btn-warning w-100 mb-3" onclick="showRecipeIdea('${
                p.name
              }', '${escapedFeatures}')">
                ✨ Get Recipe Idea
              </button>
              <div class="mb-3 fs-5 fw-bold text-success">Price: ₹${p.price.toFixed(2)} / unit</div>
              <div class="input-group mb-3">
                <span class="input-group-text">Qty:</span>
                <input type="number" class="form-control" id="qty-${p.id}" value="1" min="1" onkeypress="return event.charCode >= 48 && event.charCode <= 57"/>
              </div>
              <div class="mt-auto d-flex justify-content-between">
                <button class="btn btn-primary flex-fill me-2" onclick="addToCart(${p.id})">🛒 Add to Cart</button>
                <button class="btn btn-auth flex-fill" onclick="buyNow(${p.id})">⚡ Buy Now</button>
              </div>
            </div>
          </div>`;
        container.appendChild(card);
      });
      updateCartCount();
    })
    .catch((err) => {
      console.error(err);
      showNotification("🛑 Failed to load products.", true);
      const container = document.getElementById("products-list");
      container.innerHTML =
        '<div class="col-12 text-center py-5"><p class="lead text-muted">Error loading products. Please try again later.</p></div>';
    });
}

function addToCart(id) {
  if (!currentUserRole) {
    showNotification("Please login to add items to the cart.", true);
    showLogin();
    return;
  }
  const qtyInput = document.getElementById("qty-" + id);
  let qty = parseInt(qtyInput.value) || 1;
  if (qty < 1) {
    showNotification("Quantity must be at least 1.", true);
    qtyInput.value = 1;
    return;
  }
  if (cart[id]) cart[id] += qty;
  else cart[id] = qty;
  showNotification(
    `Added ${qty} x ${products.find((p) => p.id === id).name} to cart!`,
    false
  );
  updateCartCount();
}

function buyNow(id) {
  if (!currentUserRole) {
    showNotification("Please login to buy products.", true);
    showLogin();
    return;
  }
  const product = products.find((p) => p.id === id);
  const qtyInput = document.getElementById("qty-" + id);
  const qty = parseInt(qtyInput.value) || 1;
  if (qty < 1) {
    showNotification("Quantity must be at least 1.", true);
    qtyInput.value = 1;
    return;
  }
  cart = {};
  cart[id] = qty;
  renderCart();
  showCartPanel();
}

function updateCartCount() {
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  const badge = document.getElementById("cart-count");
  if (count > 0) {
    badge.textContent = count;
    badge.style.display = "inline-block";
  } else {
    badge.style.display = "none";
  }
}

function showCartPanel() {
  document.getElementById("cart-panel").style.display = "block";
}

function hideCartPanel() {
  document.getElementById("cart-panel").style.display = "none";
  document.getElementById("payment-msg").style.display = "none";
}

function renderCart() {
  const container = document.getElementById("cart-items");
  container.innerHTML = "";
  let total = 0;
  if (Object.keys(cart).length === 0) {
    container.innerHTML =
      '<p class="text-center text-muted py-3">Your cart is empty. Start shopping!</p>';
    document.getElementById("cart-total").textContent = "0.00";
    document.getElementById("payment-msg").style.display = "none";
    return;
  }
  Object.entries(cart).forEach(([id, qty]) => {
    const product = products.find((p) => p.id == id);
    if (!product) return;
    const subTotal = product.price * qty;
    total += subTotal;
    const div = document.createElement("div");
    div.className = "mb-3 pb-2 border-bottom";
    div.innerHTML = `
                    <div class="d-flex justify-content-between align-items-center mb-1">
                        <div>
                            <strong class="text-primary-green">${
                              product.name
                            }</strong><br>
                            <!-- Cart Product Description (Updated to show full features) -->
                            <small class="text-muted d-block mt-n1" style="font-size: 0.8rem;">${
                              product.features
                            }</small> 
                        </div>
                        <button class="btn btn-sm btn-outline-danger ms-2" onclick="removeFromCart(${id})">🗑️</button>
                    </div>
                    <div class="d-flex justify-content-between align-items-center">
                        <small>₹${product.price.toFixed(2)} x</small>
                        <input type="number" min="1" value="${qty}" class="form-control d-inline-block text-center" style="width:70px" onchange="changeQty(${id}, this.value)"/>
                        <span class="fw-bold">₹${subTotal.toFixed(2)}</span>
                    </div>`;
    container.appendChild(div);
  });
  document.getElementById("cart-total").textContent = total.toFixed(2);
  document.getElementById("payment-msg").style.display = "none";
}

function changeQty(id, qty) {
  qty = parseInt(qty);
  if (isNaN(qty) || qty < 1) {
    removeFromCart(id);
    showNotification("Item removed from cart.", false);
  } else {
    cart[id] = qty;
  }
  renderCart();
  updateCartCount();
}

function removeFromCart(id) {
  delete cart[id];
  renderCart();
  updateCartCount();
  showNotification("Item removed from cart.", false);
}

function toggleCartPanel() {
  if (!currentUserRole) {
    showNotification("Please login to view your cart.", true);
    showLogin();
    return;
  }
  const panel = document.getElementById("cart-panel");
  if (panel.style.display === "block") {
    hideCartPanel();
  } else {
    renderCart();
    showCartPanel();
  }
}

/**
 * Payment helper to handle visual selection
 */
function selectPayment(type) {
  // Remove active style from all blocks
  document
    .querySelectorAll("#checkout-modal .form-check.p-3")
    .forEach((block) => {
      block.classList.remove("bg-light");
      block.style.borderColor = "#ddd";
    });

  // Apply active style to the selected block
  if (type === "online") {
    document.getElementById("paymentOnline").checked = true;
    document
      .getElementById("paymentOnline")
      .closest(".form-check")
      .classList.add("bg-light");
  } else {
    document.getElementById("paymentCOD").checked = true;
    document
      .getElementById("paymentCOD")
      .closest(".form-check")
      .classList.add("bg-light");
  }
  // Ensure status update runs when selection is manually changed
  if (type === "online") updatePaymentStatusInModal();
}

/**
 * Helper to update bank details status in the modal
 */
function updatePaymentStatusInModal() {
  const statusDiv = document.getElementById("bank-status-message");
  const onlineRadio = document.getElementById("paymentOnline");
  const bankDetails = localStorage.getItem("bankDetails");

  if (bankDetails) {
    statusDiv.innerHTML = `<span class="text-success fw-bold">✅ Bank details linked.</span> Secure payment is available.`;
    onlineRadio.disabled = false;
    // If the radio button was disabled before, select it back if it's available now
    if (!onlineRadio.checked && !document.getElementById("paymentCOD").checked)
      onlineRadio.checked = true;
  } else {
    statusDiv.innerHTML = `
                    <span class="text-danger fw-bold">🛑 Bank details missing.</span> 
                    <a href="#" onclick="closeCheckoutModal(); showBankDetails(); return false;" class="text-danger fw-bold text-decoration-underline">Click here to add bank details.</a>
                    Online payment unavailable.
                `;
    onlineRadio.disabled = true;
    // If bank details are missing, force COD selection if online was checked
    if (onlineRadio.checked) {
      document.getElementById("paymentCOD").checked = true;
      selectPayment("cod");
    }
  }
}

/**
 * Step 1: Initiates the checkout process by checking requirements and opening the modal.
 */
function buyCart() {
  if (Object.keys(cart).length === 0) {
    showNotification("Your cart is empty!", true);
    return;
  }
  // Bank details check is now handled inside the modal via updatePaymentStatusInModal()
  openCheckoutModal();
}

/**
 * Step 2: Opens the final checkout modal and populates address fields.
 */
function openCheckoutModal() {
  const modal = document.getElementById("checkout-modal");
  const total = document.getElementById("cart-total").textContent;

  document.getElementById("modal-cart-total").textContent = total;

  // Hide the cart panel and show the modal
  hideCartPanel();
  modal.style.display = "block";

  // Check and update bank status immediately upon opening the modal
  updatePaymentStatusInModal();
  selectPayment(
    document.querySelector('input[name="paymentOption"]:checked').value
  ); // Set initial active selection

  // Populate saved address details
  const savedAddress = JSON.parse(localStorage.getItem("shippingAddress"));
  const form = document.getElementById("addressForm");

  if (savedAddress) {
    document.getElementById("fullName").value = savedAddress.fullName || "";
    document.getElementById("addressLine1").value =
      savedAddress.addressLine1 || "";
    document.getElementById("city").value = savedAddress.city || "";
    document.getElementById("pincode").value = savedAddress.pincode || "";
    document.getElementById("state").value = savedAddress.state || "";
    form.classList.add("was-validated");
  } else {
    form.classList.remove("was-validated");
  }
}

/**
 * Step 3: Closes the checkout modal.
 */
function closeCheckoutModal() {
  document.getElementById("checkout-modal").style.display = "none";
}

/**
 * Step 4: Final processing of the order from the modal.
 */
function processCheckout() {
  const form = document.getElementById("addressForm");
  const paymentType = document.querySelector(
    'input[name="paymentOption"]:checked'
  ).value;
  const bankDetailsPresent = localStorage.getItem("bankDetails");

  // 1. Validate Address Form
  if (!form.checkValidity()) {
    form.classList.add("was-validated");
    showNotification("🛑 Please fill out the entire shipping address.", true);
    return;
  }

  // 2. Validate Payment Choice vs Bank Details
  if (paymentType === "online" && !bankDetailsPresent) {
    // This check should technically be redundant if updatePaymentStatusInModal runs correctly
    showNotification(
      "🛑 Cannot choose Online Payment. Please add your bank details or select Cash on Delivery.",
      true
    );
    updatePaymentStatusInModal();
    return;
  }

  // 3. Save Address for future use
  const addressDetails = {
    fullName: document.getElementById("fullName").value,
    addressLine1: document.getElementById("addressLine1").value,
    city: document.getElementById("city").value,
    pincode: document.getElementById("pincode").value,
    state: document.getElementById("state").value,
  };
  localStorage.setItem("shippingAddress", JSON.stringify(addressDetails));

  // 4. Finalize Order
  const totalAmount = document.getElementById("modal-cart-total").textContent;
  const paymentMethodText =
    paymentType === "cod" ? "Cash on Delivery" : "Online Payment (Verified)";

  showNotification(
    `🎉 Order successful! Total: ₹${totalAmount}. Payment method: ${paymentMethodText}. Delivery to ${addressDetails.city}.`,
    false
  );

  // Clear cart and reset UI
  cart = {};
  updateCartCount();
  renderProducts(); // Re-render product list

  closeCheckoutModal();
}
