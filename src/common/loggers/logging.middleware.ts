import { Injectable } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { MiddlewareLogger } from './logger.service';
import { stringifyMasked } from './mask-sensitive';

@Injectable()
export class LoggingMiddleware {
  constructor(private loggerService: MiddlewareLogger) {}
  use(req: Request, res: Response, next: NextFunction): void {
    // Log request details
    const { method, originalUrl, body, query } = req;
    this.loggerService.log(`[Request] ${method} ${originalUrl}`);
    // passwords, OTPs and tokens are masked before logging
    this.loggerService.log('Request Body: ' + stringifyMasked(body));
    this.loggerService.log('Request Query:' + stringifyMasked(query || {}));

    // Listen for the response and log it after the response is sent
    res.on('finish', () => {
      const { method, originalUrl } = req;
      this.loggerService.log(`[Response] ${method} ${originalUrl}`);
      this.loggerService.log(`Response Status:  ${res.statusCode}`);
      this.loggerService.log(`Response Body: ${res.locals.responseBody}`);
    });

    // Proceed to the next middleware or route handler
    next();
  }
}
