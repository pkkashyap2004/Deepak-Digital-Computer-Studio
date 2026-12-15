require("dotenv").config();
const app = require("./backend/app");
const port = process.env.PORT || 5000;

app.listen(port, () => {
  console.log(`Deepak Digital Computer Studio API listening on port ${port}`);
});
