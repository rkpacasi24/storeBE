// en-CA formats as YYYY-MM-DD, in the server's time zone (the store's).
const today = () => new Date().toLocaleDateString("en-CA");

module.exports = { today };
