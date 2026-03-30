// In-memory data store — no external DB required
const users = new Map();
const sessions = new Map();
const attendances = new Map();
const quizzes = new Map();

// Seed a demo teacher account
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");

const demoTeacherId = uuidv4();
users.set("teacher@demo.com", {
  id: demoTeacherId,
  email: "teacher@demo.com",
  passwordHash: bcrypt.hashSync("demo1234", 10),
  role: "teacher",
  name: "Demo Teacher",
});

module.exports = { users, sessions, attendances, quizzes };
