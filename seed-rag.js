/**
 * Seed the RAG knowledge base with your food app's menu data.
 * Run once after starting the RAG service:
 *   node seed-rag.js
 *
 * Requires the Spring Boot backend on port 8090 and RAG service on port 8000.
 */

const axios = require("axios");

const API_URL = process.env.API_URL || "http://localhost:8090/api";
const RAG_URL = process.env.RAG_URL || "http://localhost:8000";

async function buildDocuments() {
  const docs = [];

  // Fetch menu items
  try {
    const { data: menuItems } = await axios.get(`${API_URL}/menu`);
    const items = Array.isArray(menuItems) ? menuItems : menuItems.menuItemList || [];
    items.forEach((item) => {
      const text = [
        `Menu item: ${item.name}.`,
        item.description ? `Description: ${item.description}.` : "",
        item.price != null ? `Price: $${item.price}.` : "",
        item.category?.name ? `Category: ${item.category.name}.` : "",
      ]
        .filter(Boolean)
        .join(" ");

      docs.push({
        chunk_id: `menu-${item.id}`,
        source: `menu/${item.id}`,
        text,
      });
    });
    console.log(`Fetched ${items.length} menu items.`);
  } catch (err) {
    console.warn("Could not fetch menu items:", err.message);
  }

  // Fetch categories
  try {
    const { data: categories } = await axios.get(`${API_URL}/categories/all`);
    const cats = Array.isArray(categories) ? categories : categories.categoryList || [];
    cats.forEach((cat) => {
      docs.push({
        chunk_id: `category-${cat.id}`,
        source: `categories/${cat.id}`,
        text: `Food category: ${cat.name}.${cat.description ? " " + cat.description : ""}`,
      });
    });
    console.log(`Fetched ${cats.length} categories.`);
  } catch (err) {
    console.warn("Could not fetch categories:", err.message);
  }

  // Static FAQ documents
  const faqs = [
    {
      chunk_id: "faq-ordering",
      source: "faq/ordering",
      text: "To place an order, browse the Menu, add items to your Cart, then proceed to checkout. Payment is processed securely via Stripe.",
    },
    {
      chunk_id: "faq-cart",
      source: "faq/cart",
      text: "You can view and manage your cart by clicking 'Cart' in the navigation. You can increase, decrease, or remove items before checkout.",
    },
    {
      chunk_id: "faq-account",
      source: "faq/account",
      text: "Register for an account to track your orders, save your profile, and leave reviews on menu items after your order is delivered.",
    },
    {
      chunk_id: "faq-payment",
      source: "faq/payment",
      text: "We accept all major credit and debit cards through Stripe. Payments are encrypted and secure. You will receive a confirmation after payment.",
    },
    {
      chunk_id: "faq-reviews",
      source: "faq/reviews",
      text: "After receiving your order, you can leave a review by going to Order History and selecting 'Leave Review' on a completed order.",
    },
  ];
  docs.push(...faqs);

  return docs;
}

async function main() {
  console.log("Building knowledge base documents...");
  const docs = await buildDocuments();

  if (docs.length === 0) {
    console.error("No documents to seed. Exiting.");
    process.exit(1);
  }

  console.log(`Seeding ${docs.length} documents into RAG at ${RAG_URL}...`);
  try {
    const { data } = await axios.post(`${RAG_URL}/seed`, { docs });
    console.log(`Done! Inserted ${data.inserted} chunks.`);
  } catch (err) {
    console.error("Seeding failed:", err.response?.data || err.message);
    process.exit(1);
  }
}

main();
