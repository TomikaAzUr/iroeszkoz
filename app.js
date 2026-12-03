import express from "express";
import sqlite3 from "sqlite3";
import fs from "fs";

const app = express();
app.use(express.json());

const db = new sqlite3.Database("stationery.db");

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS writing_tools (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        brand TEXT,
        type TEXT,
        color TEXT,
        price REAL,
        stock INTEGER,
        refillable INTEGER
    )`);

  db.get("SELECT COUNT(*) AS count FROM writing_tools", (err, row) => {
    if (row.count === 0) {
      const rows = fs
        .readFileSync("stationery.csv", "utf8")
        .trim()
        .split(/\r?\n/)
        .slice(1);

      rows.forEach((row) => {
        db.run(
          "INSERT INTO writing_tools VALUES (?, ?, ?, ?, ?, ?, ?)",
          row.split(","),
        );
      });
    }
  });
});

app.get("/api/tools/:id", (req, res) => {
  db.get(
    "SELECT * FROM writing_tools WHERE id = ?",
    +req.params.id,
    (err, row) => {
      if (!row) {
        return res.status(404).json({ message: "Az íróeszköz nem található." });
      }

      res.json(row);
    },
  );
});

app.get("/api/tools/brand/:brand", (req, res) => {
  db.all(
    "SELECT * FROM writing_tools WHERE brand = ?",
    req.params.brand,
    (err, rows) => {
      res.json(rows);
    },
  );
});

app.get("/api/tools/type/:type", (req, res) => {
  db.all(
    "SELECT * FROM writing_tools WHERE type = ?",
    req.params.type,
    (err, rows) => {
      res.json(rows);
    },
  );
});

app.get("/api/tools/color/:color", (req, res) => {
  db.all(
    "SELECT * FROM writing_tools WHERE color = ? COLLATE NOCASE",
    req.params.color,
    (err, rows) => {
      res.json(rows);
    },
  );
});

function valid(body) {
  return (
    body.brand &&
    body.type &&
    body.color &&
    typeof body.price === "number" &&
    body.price > 0 &&
    Number.isInteger(body.stock) &&
    body.stock >= 0 &&
    (body.refillable === 0 || body.refillable === 1)
  );
}

app.post("/api/tools", (req, res) => {
  const { brand, type, color, price, stock, refillable } = req.body;

  if (!valid(req.body)) {
    return res.status(400).json({ message: "Hibás adatok." });
  }

  db.run(
    "INSERT INTO writing_tools (brand, type, color, price, stock, refillable) VALUES (?, ?, ?, ?, ?, ?)",
    [brand, type, color, price, stock, refillable],
    function (err) {
      if (err) return res.status(500).json({ message: err.message });

      res.status(201).json({ id: this.lastID });
    },
  );
});

app.put("/api/tools/:id", (req, res) => {
  const { brand, type, color, price, stock, refillable } = req.body;

  if (!valid(req.body)) {
    return res.status(400).json({ message: "Hibás adatok." });
  }

  db.run(
    "UPDATE writing_tools SET brand=?, type=?, color=?, price=?, stock=?, refillable=? WHERE id=?",
    [brand, type, color, price, stock, refillable, +req.params.id],
    function (err) {
      if (err) return res.status(500).json({ message: err.message });

      if (this.changes === 0) {
        return res.status(404).json({ message: "Az íróeszköz nem található." });
      }

      res.json({ message: "Sikeres módosítás." });
    },
  );
});

app.delete("/api/tools/:id", (req, res) => {
  db.run(
    "DELETE FROM writing_tools WHERE id = ?",
    +req.params.id,
    function (err) {
      if (err) return res.status(500).json({ message: err.message });

      if (this.changes === 0) {
        return res.status(404).json({ message: "Az íróeszköz nem található." });
      }

      res.json({ message: "Az íróeszköz sikeresen törölve." });
    },
  );
});

app.listen(3000, () => {
  console.log("Szerver fut: http://localhost:3000");
});
