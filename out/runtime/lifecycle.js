"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode_1 = __importDefault(require("vscode"));
const i18n_1 = require("../i18n");
const logger_1 = require("../logger");
const actions_1 = require("./actions");
const commands_1 = require("./commands");
const diagnostics_1 = require("./diagnostics");
const provider_1 = require("./provider");
const welcome_1 = require("./welcome");
async function activate(context) {
    await (0, diagnostics_1.initializeDiagnostics)(context);
    (0, commands_1.registerCommands)(context);
    (0, actions_1.registerActionUrls)(context);
    try {
        const provider = (0, provider_1.registerProvider)(context);
        forceByokWithoutCopilotAuth(context);
        void (0, welcome_1.showWelcomeIfNeeded)(context, provider).catch((error) => {
            logger_1.logger.warn((0, i18n_1.t)('extension.welcomeFailed'), error);
        });
        logger_1.logger.info(`Extension activated version=${context.extension.packageJSON.version}`);
    }
    catch (error) {
        logger_1.logger.error('Failed to activate DeepSeek extension', error);
        void vscode_1.default.window.showErrorMessage((0, i18n_1.t)('extension.activateFailed'));
        throw error;
    }
}
/**
 * FORK PATCH: GitHub-авторизация не должна блокировать BYOK-модели.
 *
 * Встроенное расширение Copilot Chat при старте и при смене auth-состояния
 * выставляет контекстный ключ `github.copilot.clientByokEnabled` в false,
 * если GitHub-сессия есть, но Copilot-токен получить не удалось (например,
 * нет доступа к api.github.com без VPN). После этого workbench скрывает
 * BYOK-модели и блокирует отправку в чат (кнопка Sign In).
 *
 * Пока наш провайдер DeepSeek активен, принудительно держим ключ в true.
 */
function forceByokWithoutCopilotAuth(context) {
    const apply = () => {
        void vscode_1.default.commands
            .executeCommand('setContext', 'github.copilot.clientByokEnabled', true)
            .then(undefined, () => { });
    };
    apply();
    // Copilot Chat пересчитывает ключ асинхронно после получения/потери токена.
    // Небольшой периодический refresh гарантирует победу нашего значения.
    const timer = setInterval(apply, 1000);
    context.subscriptions.push(new vscode_1.default.Disposable(() => clearInterval(timer)));
    if (vscode_1.default.lm && typeof vscode_1.default.lm.onDidChangeChatModels === 'function') {
        context.subscriptions.push(vscode_1.default.lm.onDidChangeChatModels(() => apply()));
    }
}
function deactivate() {
    // VS Code closes extension-host RPC before deactivation; only release local resources here.
    logger_1.logger.info('Extension deactivated');
    logger_1.logger.dispose();
}
//# sourceMappingURL=lifecycle.js.map