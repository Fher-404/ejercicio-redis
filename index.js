
import express from 'express';
import axios from 'axios';
import responseTime  from 'response-time';
import { createClient } from 'redis';


const app = express();
const PORT = 3000;


//cliente de redis

const redisClient = createClient({
    host: '127.0.0.1',
    port: 6379
})


app.use(responseTime());

//?------------------------------Endopoint para obtener los personajes de Rick and Morty------------------------------

app.get('/characters', async (req, res) => {
    try {
        //Consultar si hay algo guardado en redis, si es asi, se devuelve esa informacion

        const reply  = await redisClient.get('characters');

        //Si la tiene en cache, se devuelve esa informacion
        if (reply) {
            return res.json(JSON.parse(reply));
        }

        //En caso de que no tenga la informacion en cache, se hace la consulta a la api externa, se guarda en redis y se devuelve la informacion al cliente
        const response = await axios.get('https://rickandmortyapi.com/api/character');

        ///Guarda los datos en redis la primera vez que una persona hace la consulta, y luego se guardan en cache por 1 hora, para que las siguientes consultas sean mas rapidas
        const saveResults = await redisClient.set('characters', JSON.stringify(response.data), 'EX', 3600);
        res.json(response.data);

        
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch characters' });
    }
});


//?------------------------------Endopoint obtener un personaje de Rick and Morty------------------------------

app.get('/characters/:id', async (req, res) => {
    
    try {
        const { id } = req.params;
        const reply = await redisClient.get(id);

        if (reply) {
            return res.json(JSON.parse(reply));
        }

        const reponse = await axios.get(`https://rickandmortyapi.com/api/character/${id}`);

        const SaveResults = await redisClient.set(id, JSON.stringify(reponse.data), 'EX', 3600);
        console.log(SaveResults);

        res.json(reponse.data);

    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch character' });
    }
});


const main = async () => {
    await redisClient.connect();
    console.log('Server is running on port', PORT);
    app.listen(PORT)
}

main();