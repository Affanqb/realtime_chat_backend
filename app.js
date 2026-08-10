const express = require('express')


const app = express()
const PORT = 3000

app.use('/health',(req,res)=>{
    return res.status(200).json({success:true,message: "Server is healthy!!!" })
})
app.listen(PORT,()=>{
    console.log(`server listening at port ${PORT}`);
    
})

