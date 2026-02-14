// api/health.js - Route santé
module.exports = (req, res) => {
    res.status(200).json({ 
        status: 'OK', 
        message: '✅ Backend actif !',
        timestamp: new Date().toISOString()
    });
};
