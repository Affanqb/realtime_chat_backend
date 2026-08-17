const {createClient} = require('redis');
 
const redisClient = createClient({
    url: "redis://localhost:6969"
});


redisClient.on('connect',()=>{
    console.log
    ("✅ Redis Connected");
    
})

redisClient.on("error", (err) => {
    console.log("Redis Error:", err.message);
});

(async () => {
    await redisClient.connect();
})();

module.exports = redisClient;