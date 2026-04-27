const express = require('express');
const router = express.Router();
const db = require('../config/db');
const validateBody = require('../middlewares/validateBody');
const auth = require('../middlewares/auth');
const checkRole = require('../middlewares/checkRole');

/**
 * GET all categories
 */
router.get('/', async (req, res, next) => {
  try {
    const [rows] = await db.query("SELECT * FROM categories");
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

/**
 * POST add category
 */
router.post(
  '/',auth, checkRole('admin'),
  validateBody(['name']),
  async (req, res, next) => {
    try {
      const { name } = req.body;

      await db.query(
        "INSERT INTO categories (name) VALUES (?)",
        [name]
      );

      res.status(201).json({ message: "Category added successfully" });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PUT update category
 */
router.put(
  '/:id',auth, checkRole('admin'),
  validateBody(['name']),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { name } = req.body;

      const [result] = await db.query(
        "UPDATE categories SET name = ? WHERE id = ?",
        [name, id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Category not found" });
      }

      res.json({ message: "Category updated successfully" });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * DELETE category
 */
router.delete('/:id',auth, checkRole('admin'), async (req, res) => {
  try {
    const { id } = req.params;

    await db.query(
      "DELETE FROM categories WHERE id = ?",
      [id]
    );

    res.json({ message: "Category deleted successfully" });

  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).json({
        message: "Cannot delete category: it has related products"
      });
    }

    res.status(500).json({ message: "Server error" });
  }
});



module.exports = router;