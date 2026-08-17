const redis = require('../config/redis');

async function setValue(key, value, expiry = null) {
    const serializedValue =
        typeof value === 'string'
            ? value
            : JSON.stringify(value);

    if (expiry) {
        return redis.set(key, serializedValue, {
            EX: expiry
        });
    }

    return redis.set(key, serializedValue);
}

async function getValue(key) {
    const value = await redis.get(key);

    if (!value) {
        return null;
    }

    try {
        return JSON.parse(value);
    } catch (error) {
        return value;
    }
}

async function deleteValue(key) {
    return redis.del(key);
}

async function exists(key) {
    return redis.exists(key);
}

async function setExpiry(key, seconds) {
    return redis.expire(key, seconds);
}

async function getTTL(key) {
    return redis.ttl(key);
}

module.exports = {
    setValue,
    getValue,
    deleteValue,
    exists,
    setExpiry,
    getTTL
};