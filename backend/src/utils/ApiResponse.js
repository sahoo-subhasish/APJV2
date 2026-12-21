class ApiResponse {
    constructor(
        statusCode,
        data,
        messsage = "success",
    ){
        this.statusCode = statusCode
        this.messsage = messsage
        this.data = data
        this.success = statusCode < 400
    }
}

export {ApiResponse};