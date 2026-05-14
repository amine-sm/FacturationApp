const db = require("../database/db");

function generateInvoiceNumber(index) {
  const year = new Date().getFullYear();
  return `FAC-${year}-${String(index).padStart(4, "0")}`;
}

function calculateLineTotal(quantity, unitPrice, tva) {
  const ht = Number(quantity) * Number(unitPrice);
  const tvaAmount = ht * (Number(tva) / 100);
  return ht + tvaAmount;
}

function calculateInvoiceTotals(items, discount = 0) {
  let subtotal = 0;
  let tvaTotal = 0;

  for (const item of items) {
    const quantity = Number(item.quantity || 1);
    const unitPrice = Number(item.unit_price || 0);
    const tva = Number(item.tva || 0);

    const lineHT = quantity * unitPrice;
    const lineTVA = lineHT * (tva / 100);

    subtotal += lineHT;
    tvaTotal += lineTVA;
  }

  const total = subtotal + tvaTotal - Number(discount || 0);

  return {
    subtotal,
    tva_total: tvaTotal,
    discount: Number(discount || 0),
    total,
  };
}

const clients = [
  {
    name: "SARL Techno Plus",
    email: "contact@technoplus.dz",
    phone: "0550000001",
    address: "Alger Centre, Alger",
    nif: "123456789012345",
    nis: "001234567890123",
    rc: "16/00-1234567B23",
    ai: "AI-001",
  },
  {
    name: "EURL Digital Services",
    email: "info@digitalservices.dz",
    phone: "0550000002",
    address: "Oran, Algérie",
    nif: "223456789012345",
    nis: "002234567890123",
    rc: "31/00-2234567B23",
    ai: "AI-002",
  },
  {
    name: "Mohamed Amine",
    email: "amine.client@gmail.com",
    phone: "0550000003",
    address: "Blida, Algérie",
    nif: "",
    nis: "",
    rc: "",
    ai: "",
  },
  {
    name: "Entreprise El Baraka",
    email: "contact@elbaraka.dz",
    phone: "0550000004",
    address: "Constantine, Algérie",
    nif: "323456789012345",
    nis: "003234567890123",
    rc: "25/00-3234567B23",
    ai: "AI-003",
  },
];

const products = [
  {
    name: "Création site web vitrine",
    description: "Développement site web professionnel avec Next.js",
    price: 60000,
    tva: 19,
  },
  {
    name: "Application web de gestion",
    description: "Développement application dashboard admin",
    price: 150000,
    tva: 19,
  },
  {
    name: "Maintenance mensuelle",
    description: "Correction bugs, sauvegarde et assistance",
    price: 25000,
    tva: 19,
  },
  {
    name: "Hébergement annuel",
    description: "Hébergement, nom de domaine et configuration serveur",
    price: 18000,
    tva: 19,
  },
  {
    name: "Design logo",
    description: "Création identité visuelle simple",
    price: 12000,
    tva: 19,
  },
];

try {
  const seed = db.transaction(() => {
    console.log("🧹 Nettoyage des anciennes données de test...");

    db.prepare("DELETE FROM payments").run();
    db.prepare("DELETE FROM invoice_items").run();
    db.prepare("DELETE FROM invoices").run();
    db.prepare("DELETE FROM products").run();
    db.prepare("DELETE FROM clients").run();

    db.prepare("DELETE FROM sqlite_sequence WHERE name IN ('payments', 'invoice_items', 'invoices', 'products', 'clients')").run();

    console.log("👥 Insertion clients...");

    const insertClient = db.prepare(`
      INSERT INTO clients (
        name,
        email,
        phone,
        address,
        nif,
        nis,
        rc,
        ai
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const clientIds = clients.map((client) => {
      const result = insertClient.run(
        client.name,
        client.email,
        client.phone,
        client.address,
        client.nif,
        client.nis,
        client.rc,
        client.ai
      );

      return result.lastInsertRowid;
    });

    console.log("📦 Insertion produits/services...");

    const insertProduct = db.prepare(`
      INSERT INTO products (
        name,
        description,
        price,
        tva
      )
      VALUES (?, ?, ?, ?)
    `);

    const productIds = products.map((product) => {
      const result = insertProduct.run(
        product.name,
        product.description,
        product.price,
        product.tva
      );

      return result.lastInsertRowid;
    });

    console.log("🧾 Insertion factures...");

    const invoicesData = [
      {
        client_id: clientIds[0],
        status: "paid",
        discount: 0,
        issue_date: "2026-05-01",
        due_date: "2026-05-10",
        notes: "Merci pour votre confiance.",
        items: [
          {
            product_id: productIds[0],
            description: "Création site web vitrine",
            quantity: 1,
            unit_price: 60000,
            tva: 19,
          },
          {
            product_id: productIds[4],
            description: "Design logo",
            quantity: 1,
            unit_price: 12000,
            tva: 19,
          },
        ],
        payments: [
          {
            amount: 85680,
            method: "cash",
            payment_date: "2026-05-02",
            note: "Paiement complet",
          },
        ],
      },
      {
        client_id: clientIds[1],
        status: "sent",
        discount: 10000,
        issue_date: "2026-05-05",
        due_date: "2026-05-20",
        notes: "Facture avec remise commerciale.",
        items: [
          {
            product_id: productIds[1],
            description: "Application web de gestion",
            quantity: 1,
            unit_price: 150000,
            tva: 19,
          },
          {
            product_id: productIds[3],
            description: "Hébergement annuel",
            quantity: 1,
            unit_price: 18000,
            tva: 19,
          },
        ],
        payments: [],
      },
      {
        client_id: clientIds[2],
        status: "paid",
        discount: 0,
        issue_date: "2026-05-08",
        due_date: "2026-05-15",
        notes: "Maintenance mensuelle.",
        items: [
          {
            product_id: productIds[2],
            description: "Maintenance mensuelle",
            quantity: 2,
            unit_price: 25000,
            tva: 19,
          },
        ],
        payments: [
          {
            amount: 59500,
            method: "baridi",
            payment_date: "2026-05-08",
            note: "Paiement BaridiMob",
          },
        ],
      },
      {
        client_id: clientIds[3],
        status: "draft",
        discount: 5000,
        issue_date: "2026-05-12",
        due_date: "2026-05-25",
        notes: "Facture brouillon.",
        items: [
          {
            product_id: productIds[0],
            description: "Création site web vitrine",
            quantity: 1,
            unit_price: 60000,
            tva: 19,
          },
          {
            product_id: productIds[2],
            description: "Maintenance mensuelle",
            quantity: 1,
            unit_price: 25000,
            tva: 19,
          },
        ],
        payments: [],
      },
      {
        client_id: clientIds[0],
        status: "cancelled",
        discount: 0,
        issue_date: "2026-04-20",
        due_date: "2026-04-30",
        notes: "Facture annulée pour test.",
        items: [
          {
            product_id: productIds[4],
            description: "Design logo",
            quantity: 1,
            unit_price: 12000,
            tva: 19,
          },
        ],
        payments: [],
      },
    ];

    const insertInvoice = db.prepare(`
      INSERT INTO invoices (
        invoice_number,
        client_id,
        status,
        subtotal,
        tva_total,
        discount,
        total,
        issue_date,
        due_date,
        notes
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertItem = db.prepare(`
      INSERT INTO invoice_items (
        invoice_id,
        product_id,
        description,
        quantity,
        unit_price,
        tva,
        total
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const insertPayment = db.prepare(`
      INSERT INTO payments (
        invoice_id,
        amount,
        method,
        payment_date,
        note
      )
      VALUES (?, ?, ?, ?, ?)
    `);

    invoicesData.forEach((invoiceData, index) => {
      const totals = calculateInvoiceTotals(
        invoiceData.items,
        invoiceData.discount
      );

      const invoiceNumber = generateInvoiceNumber(index + 1);

      const result = insertInvoice.run(
        invoiceNumber,
        invoiceData.client_id,
        invoiceData.status,
        totals.subtotal,
        totals.tva_total,
        totals.discount,
        totals.total,
        invoiceData.issue_date,
        invoiceData.due_date,
        invoiceData.notes
      );

      const invoiceId = result.lastInsertRowid;

      invoiceData.items.forEach((item) => {
        const lineTotal = calculateLineTotal(
          item.quantity,
          item.unit_price,
          item.tva
        );

        insertItem.run(
          invoiceId,
          item.product_id,
          item.description,
          item.quantity,
          item.unit_price,
          item.tva,
          lineTotal
        );
      });

      invoiceData.payments.forEach((payment) => {
        insertPayment.run(
          invoiceId,
          payment.amount,
          payment.method,
          payment.payment_date,
          payment.note
        );
      });
    });
  });

  seed();

  console.log("✅ Données de test insérées avec succès");
  console.log("👥 Clients :", clients.length);
  console.log("📦 Produits :", products.length);
  console.log("🧾 Factures : 5");
  console.log("💰 Paiements : 2");

  process.exit(0);
} catch (error) {
  console.error("❌ Erreur insertion données :", error);
  process.exit(1);
}