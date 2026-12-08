type LogLevel = 'info' | 'warn' | 'error' | 'debug';

interface LogContext {
  [key: string]: unknown;
}

function formatMessage(level: LogLevel, message: string, context?: LogContext) {
  const payload = {
    ts: new Date().toISOString(),
    level,
    msg: message,
    ...(context ? { context } : {}),
  };
  return JSON.stringify(payload);
}

export const logger = {
  info(message: string, context?: LogContext) {
    process.stdout.write(formatMessage('info', message, context) + '\n');
  },
  warn(message: string, context?: LogContext) {
    console.warn(formatMessage('warn', message, context));
  },
  error(message: string, context?: LogContext) {
    console.error(formatMessage('error', message, context));
  },
  debug(message: string, context?: LogContext) {
    if (process.env.NODE_ENV !== 'production') {
      process.stdout.write(formatMessage('debug', message, context) + '\n');
    }
  },
};
