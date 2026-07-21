// Status codes
const httpStatusCodes = require('http-status-codes')

// Libraries
const logger = require('pino')();

// Create a response object
class ResponseObject {
    constructor(responseCode=httpStatusCodes.StatusCodes.ACCEPTED, message = '', errors = []) {
        this.responseCode = responseCode;
        this.message = message;
        this.timeGenerated = Date.now();
        this.errors = errors;
    }
}

// Format and return response
const formatResponse = (resObject, responseCode=httpStatusCodes.StatusCodes.ACCEPTED, message, errors = []) => {
    const response = new ResponseObject(responseCode, message, null, errors)
    try {
        if(resObject) {
            // resObject.statusMessage = message || ""
            resObject.status(responseCode).json(response);
        }
        else
            throw Error('No resObject was found')
    } catch(ex) {
        resObject.status(httpStatusCodes.StatusCodes.INTERNAL_SERVER_ERROR).json(response);
        logger.error(ex)
    }
}

module.exports = { formatResponse };