const starterCatalog = [
  {
    name: "Income Certificate Assistance",
    category: "Government Services",
    description: "Guidance on the Uttar Pradesh income certificate application process and supporting documents.",
    price: 60,
    offers: ["Supporting document checklist"]
  },
  {
    name: "Caste Certificate Assistance",
    category: "Government Services",
    description: "Guidance on the Uttar Pradesh caste certificate application process and official application channel.",
    price: 60,
    offers: ["Supporting document checklist"]
  },
  {
    name: "Domicile Certificate",
    category: "Government Services",
    description: "Guidance on the Uttar Pradesh domicile certificate application process and supporting documents.",
    price: 80,
    offers: ["Supporting document checklist"]
  },
  {
    name: "PAN Card Application Assistance",
    category: "Identity Services",
    description: "Help understanding PAN application steps and required documents.",
    price: 100,
    offers: ["Document checklist"]
  },
  {
    name: "Voter ID Assistance",
    category: "Identity Services",
    description: "Guidance for voter registration and correction requests through official channels.",
    price: 80,
    offers: ["Application guidance"]
  },
  {
    name: "Ayushman Card Assistance",
    category: "Government Services",
    description: "Guidance on eligibility checks and official Ayushman card application steps.",
    price: 50,
    offers: ["Eligibility guidance"]
  },
  {
    name: "Ration Card Assistance",
    category: "Government Services",
    description: "Support with understanding ration card application and correction steps.",
    price: 100,
    offers: ["Document checklist"]
  },
  {
    name: "Birth Certificate Guidance",
    category: "Government Services",
    description: "Information about the appropriate local authority and supporting records.",
    price: 100,
    offers: ["Application guidance"]
  },
  {
    name: "Income Certificate Renewal Help",
    category: "Government Services",
    description: "Guidance for renewal and checking the appropriate application channel.",
    price: 50,
    offers: ["Renewal checklist"]
  },
  {
    name: "Scholarship Form Assistance",
    category: "Student Services",
    description: "Help understanding scholarship forms, eligibility details and required documents.",
    price: 100,
    offers: ["Form checklist"]
  },
  {
    name: "Job Application Assistance",
    category: "Career Services",
    description: "Support with online job application forms and document preparation.",
    price: 100,
    offers: ["Application support"]
  },
  {
    name: "Exam Form Assistance",
    category: "Student Services",
    description: "Guidance for online examination forms and common document requirements.",
    price: 80,
    offers: ["Form checklist"]
  },
  {
    name: "Online Form Filling",
    category: "Digital Services",
    description: "Assistance with online forms and accurate document entry.",
    price: 50,
    offers: ["Form filling support"]
  },
  {
    name: "Printing & Scanning Service",
    category: "Computer Services",
    description: "Document printing, scanning and digital file preparation.",
    price: 10,
    offers: ["Print and scan service"]
  },
  {
    name: "Resume & Typing Service",
    category: "Computer Services",
    description: "Typing and resume formatting support for study and job applications.",
    price: 100,
    offers: ["Formatting support"]
  },
  {
    name: "HP Pavilion 15",
    category: "Laptops",
    description: "Premium laptop from Deepak Digital Computer Studio.",
    price: 54999,
    image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80",
    offers: ["Featured product"]
  },
  {
    name: "Logitech MX Master 3S",
    category: "Accessories",
    description: "Premium wireless mouse from Deepak Digital Computer Studio.",
    price: 7499,
    image: "https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=900&q=80",
    offers: ["Featured product"]
  },
  {
    name: "Mechanical Keyboard",
    category: "Accessories",
    description: "Mechanical keyboard from Deepak Digital Computer Studio.",
    price: 3999,
    image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80",
    offers: ["Featured product"]
  },
  {
    name: "24-inch FHD Monitor",
    category: "Monitors",
    description: "Full HD monitor from Deepak Digital Computer Studio.",
    price: 11999,
    image: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80",
    offers: ["Featured product"]
  }
];

export const starterProducts = starterCatalog.map((product, index) => ({
  _id: "ddcs-starter-" + (index + 1),
  slug: "ddcs-starter-" + (index + 1),
  views: 0,
  inquiries: 0,
  reviewCount: 0,
  rating: 0,
  service: false,
  starterCatalog: true,
  ...product
}));

export function mergeProductsWithStarterCatalog(products) {
  const liveProducts = Array.isArray(products) ? products : [];
  const names = new Set(liveProducts.map(product => String(product.name || "").trim().toLowerCase()));
  return [
    ...liveProducts,
    ...starterProducts.filter(product => !names.has(product.name.toLowerCase()))
  ];
}

export function canCheckoutWithLiveInventory(cart, products, catalogReady) {
  if (!catalogReady || !Array.isArray(cart) || !Array.isArray(products) || cart.length === 0) {
    return false;
  }
  return cart.every(item => products.some(product =>
    product._id === item._id && !product.starterCatalog
  ));
}
