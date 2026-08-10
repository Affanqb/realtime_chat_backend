function successResponse(res, statusCode, message, data = null) {
    return res.status(statusCode).json({
        success: true,
        message,
        data
    });
}

function errorResponse(res, statusCode, message, data = null) {
    return res.status(statusCode).json({
        success: false,
        message,
        data
    });
}

module.exports = {
    successResponse,
    errorResponse
};