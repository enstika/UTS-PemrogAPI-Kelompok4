const express = require('express');
const produkController = require('../controllers/produkController');
const parseId = require('../middlewares/parseId');
const { validateProduk, validatePatch } = require('../middlewares/validateProduk');

const router = express.Router();

router.get('/', produkController.getAll);
router.post('/', validateProduk, produkController.create);

router.get('/:id', parseId, produkController.getById);
router.put('/:id', parseId, validateProduk, produkController.update);
router.patch('/:id/restore', parseId, produkController.restore);
router.patch('/:id', parseId, validatePatch, produkController.patch);
router.delete('/:id/permanent', parseId, produkController.permanentDelete);
router.delete('/:id', parseId, produkController.remove);

module.exports = router;
