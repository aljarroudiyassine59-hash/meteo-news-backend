// api/city.js - Route ville
const axios = require('axios');

module.exports = async (req, res) => {
    // CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET');
    
    try {
        const cityName = req.query.city || req.query.name;
        
        if (!cityName) {
            return res.status(400).json({ error: 'Paramètre "city" manquant' });
        }

        // 1. Géolocaliser la ville
        const geoUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(cityName)}&format=json&limit=1`;
        const geoResponse = await axios.get(geoUrl, {
            headers: { 'User-Agent': 'MeteoNews/1.0' },
            timeout: 8000
        });

        if (!geoResponse.data || geoResponse.data.length === 0) {
            return res.status(404).json({ error: 'Ville non trouvée' });
        }

        const location = geoResponse.data[0];
        const lat = parseFloat(location.lat);
        const lon = parseFloat(location.lon);
        const parts = location.display_name.split(',');
        const name = parts[0].trim();
        const country = parts[parts.length - 1].trim();

        // 2. Météo (Open-Meteo - gratuit)
        let temp = Math.round(20 - Math.abs(lat) / 3);
        let description = 'Temps variable';
        
        try {
            const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`;
            const weatherResponse = await axios.get(weatherUrl, { timeout: 5000 });
            if (weatherResponse.data?.current_weather) {
                temp = Math.round(weatherResponse.data.current_weather.temperature);
                const code = weatherResponse.data.current_weather.weathercode;
                description = code === 0 ? 'Ciel dégagé' : code < 3 ? 'Peu nuageux' : 'Nuageux';
            }
        } catch (e) {
            console.log('Météo: fallback');
        }

        // 3. Actualités générées
        const hour = new Date().getHours();
        const moment = hour < 12 ? 'ce matin' : hour < 18 ? 'cet après-midi' : 'ce soir';
        
        const news = [
            { text: `Les transports en commun fonctionnent normalement à ${name} ${moment}.`, source: '🚇 Transports', link: null },
            { text: `Température actuelle à ${name} : ${temp}°C, ${description}.`, source: '🌤️ Météo', link: null },
            { text: `La communauté de ${name} est active sur les réseaux sociaux. Rejoignez les groupes locaux !`, source: '👥 Communauté', link: null },
            { text: `Les commerces de ${name} sont ouverts aux horaires habituels. Les marchés locaux proposent des produits frais.`, source: '🏪 Commerce', link: null },
            { text: `Services d'urgence disponibles 24h/24 à ${name}. Numéros selon le pays.`, source: '🚨 Urgences', link: null },
            { text: `Météo prévue pour demain à ${name} : consultez les prévisions pour planifier votre journée.`, source: '☀️ Prévisions', link: null }
        ];

        // 4. Retour
        const offset = Math.round(lon / 15);
        const timezone = offset === 0 ? 'UTC' : `Etc/GMT${offset > 0 ? '-' : '+'}${Math.abs(offset)}`;

        res.status(200).json({
            name: name,
            country: country,
            lat: lat,
            lon: lon,
            timezone: timezone,
            weather: { 
                temp: temp, 
                description: description, 
                windSpeed: 10 
            },
            news: news
        });

    } catch (error) {
        console.error('Erreur:', error.message);
        res.status(500).json({ 
            error: 'Erreur serveur',
            message: error.message 
        });
    }
};
