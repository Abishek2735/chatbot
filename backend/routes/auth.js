const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");
const { users } = require("../store");
const { JWT_SECRET } = require("../middleware/auth");

// Teacher login
router.post("/teacher/login", async (req, res) => {
  const { email, password } = req.body;
  const user = users.get(email);
  if (!user || user.role !== "teacher") {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return res.status(401).json({ error: "Invalid credentials" });
  const token = jwt.sign({ id: user.id, email: user.email, role: "teacher", name: user.name }, JWT_SECRET, { expiresIn: "24h" });
  res.json({ token, userId: user.id, name: user.name, role: "teacher" });
});

// Teacher register
router.post("/teacher/register", async (req, res) => {
  const { email, password, name } = req.body;
  if (users.has(email)) return res.status(400).json({ error: "Email already registered" });
  const id = uuidv4();
  const passwordHash = await bcrypt.hash(password, 10);
  users.set(email, { id, email, passwordHash, role: "teacher", name });
  const token = jwt.sign({ id, email, role: "teacher", name }, JWT_SECRET, { expiresIn: "24h" });
  res.json({ token, userId: id, name, role: "teacher" });
});

// Student join (no password required by default)
router.post("/student/login", async (req, res) => {
  const { name, roomCode } = req.body;
  if (!name || !roomCode) return res.status(400).json({ error: "Name and room code required" });
  const id = uuidv4();
  const token = jwt.sign({ id, name, role: "student", roomCode }, JWT_SECRET, { expiresIn: "12h" });
  res.json({ token, userId: id, name, role: "student", roomCode });
});

module.exports = router;
