const { db } = require("../services/database");
const { seedDb } = require("../services/catalogSeed");
const { Product, Inquiry } = require("../models");
const { sendTemplateMessage } = require("../services/whatsappService");

function escapeRegex(value) {
  const special = ".^$*+?()[]{}|\\";
  return [...value].map(char => special.includes(char) ? "\\" + char : char).join("");
}

function registerProductController(router) {
  router.get("/api/products", async (req, res) => {
    try {
      await seedDb();
      const q = String(req.query.q || "").trim().slice(0, 100);
      const category = String(req.query.category || "").trim().slice(0, 80);
      const safeQuery = escapeRegex(q);
      const filter = {
        active: true,
        ...(safeQuery ? { $or: [{ name: new RegExp(safeQuery, "i") }, { category: new RegExp(safeQuery, "i") }] } : {}),
        ...(category ? { category } : {})
      };
      return res.json(await Product.find(filter).sort({ featured: -1, createdAt: -1 }));
    } catch (error) {
      console.error("Product catalogue failed:", error.message);
      return res.status(500).json({ message: "Could not load the catalogue right now." });
    }
  });

  router.get("/api/products/:slug", async (req, res) => {
    try {
      await seedDb();
      const product = await Product.findOne({ slug: req.params.slug, active: true });
      if (!product) return res.status(404).json({ message: "Product not found" });
      return res.json(product);
    } catch (error) {
      console.error("Product lookup failed:", error.message);
      return res.status(500).json({ message: "Could not load this service right now." });
    }
  });

  router.post("/api/products/:slug/view", async (req, res) => {
    try {
      await db();
      const product = await Product.findOneAndUpdate(
        { slug: req.params.slug, active: true },
        { $inc: { views: 1 } },
        { new: true, projection: { views: 1 } }
      );
      if (!product) return res.status(404).json({ message: "Service not found" });
      return res.json({ views: product.views });
    } catch (error) {
      console.error("Product view update failed:", error.message);
      return res.status(503).json({ message: "Could not record this view right now." });
    }
  });

  router.post("/api/products/:slug/inquiry", async (req, res) => {
    try {
      await db();
      const name = String(req.body?.name || "").trim();
      const phone = String(req.body?.phone || "").trim();
      const note = String(req.body?.note || "").trim();
      const digits = phone.replace(/\D/g, "");
      if (name.length < 2 || name.length > 100 || !/^\+?[0-9\s().-]{10,20}$/.test(phone) || digits.length < 10 || digits.length > 15 || note.length > 1000) {
        return res.status(400).json({ message: "Please enter your name and a valid contact number." });
      }

      const product = await Product.findOne({ slug: req.params.slug, active: true });
      if (!product) return res.status(404).json({ message: "Service not found" });

      await Inquiry.create({
        productId: product._id.toString(),
        productName: product.name,
        name,
        phone,
        note,
        whatsappOptIn: req.body?.whatsappOptIn === true
      });

      product.inquiries = (Number(product.inquiries) || 0) + 1;
      await product.save();

      let whatsapp = { sent: false, skipped: true };
      if (req.body?.whatsappOptIn === true) {
        try {
          whatsapp = await sendTemplateMessage({
            to: phone,
            templateName: process.env.WHATSAPP_GENERAL_TEMPLATE || "ddcs_form_confirmation",
            language: process.env.WHATSAPP_TEMPLATE_LANGUAGE || "hi",
            parameters: [name, product.name]
          });
        } catch (notificationError) {
          console.error("Service inquiry WhatsApp notification failed:", notificationError.message);
          whatsapp = { sent: false, skipped: false };
        }
      }

      return res.status(201).json({
        success: true,
        inquiries: product.inquiries,
        whatsapp,
        message: "Enquiry received. Our team will contact you soon."
      });
    } catch (error) {
      console.error("Product inquiry failed:", error.message);
      return res.status(500).json({ message: "Could not submit enquiry. Please try again." });
    }
  });
}

module.exports = { registerProductController };
