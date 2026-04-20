const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
    getDSALogs,
    createDSALog,
    updateDSALog,
    deleteDSALog,
    getDSAStats,
} = require('../controllers/dsaController');

router.get('/stats', protect, getDSAStats);
router.route('/').get(protect, getDSALogs).post(protect, createDSALog);
router.route('/:id').put(protect, updateDSALog).delete(protect, deleteDSALog);

module.exports = router;
