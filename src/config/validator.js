/**
 * Configuration Validator
 * Validates environment variables on startup and provides helpful error messages
 */

class ConfigValidator {
    constructor() {
        this.errors = [];
        this.warnings = [];
    }

    validate() {
        this.errors = [];
        this.warnings = [];

        this.validateServerConfig();
        this.validateDataSource();
        this.validateAIServices();
        this.validateOptionalServices();

        return {
            isValid: this.errors.length === 0,
            errors: this.errors,
            warnings: this.warnings
        };
    }

    validateServerConfig() {
        const port = process.env.PORT;
        if (port && (isNaN(port) || port < 1 || port > 65535)) {
            this.errors.push('PORT must be a valid port number (1-65535)');
        }

        const adminPassword = process.env.ADMIN_PASSWORD;
        if (!adminPassword) {
            this.errors.push('ADMIN_PASSWORD is required but not set');
        } else if (adminPassword === 'admin123' || adminPassword === 'password') {
            this.warnings.push('ADMIN_PASSWORD is using a weak default value - change it in production!');
        }

        const overlayKey = process.env.OVERLAY_API_KEY;
        if (!overlayKey) {
            this.warnings.push('OVERLAY_API_KEY not set - overlay authentication will fail');
        }
    }

    validateDataSource() {
        const dataSource = process.env.DATA_SOURCE || 'scraper';
        const validSources = ['scraper', 'rapidapi', 'mock'];

        if (!validSources.includes(dataSource)) {
            this.errors.push(`DATA_SOURCE must be one of: ${validSources.join(', ')}`);
            return;
        }

        if (dataSource === 'rapidapi') {
            const rapidApiKey = process.env.RAPIDAPI_KEY;
            if (!rapidApiKey) {
                this.errors.push('DATA_SOURCE is set to "rapidapi" but RAPIDAPI_KEY is not configured');
            }
        }
    }

    validateAIServices() {
        const geminiKey = process.env.GEMINI_API_KEY;
        if (!geminiKey) {
            this.warnings.push('GEMINI_API_KEY not set - AI commentary generation will be disabled');
        }

        const googleKey = process.env.GOOGLE_API_KEY;
        if (!googleKey) {
            this.warnings.push('GOOGLE_API_KEY not set - Google Cloud TTS will be unavailable');
        }
    }

    validateOptionalServices() {
        if (process.env.NODE_ENV === 'production') {
            if (!process.env.OBS_WS_PASSWORD) {
                this.warnings.push('OBS_WS_PASSWORD not set - OBS WebSocket may not connect');
            }
        }
    }

    printResults() {
        const result = this.validate();

        console.log('\n==========================================');
        console.log('  CONFIGURATION VALIDATION');
        console.log('==========================================\n');

        if (result.warnings.length > 0) {
            console.log('⚠️  WARNINGS:');
            result.warnings.forEach(w => console.log(`   - ${w}`));
            console.log('');
        }

        if (result.errors.length > 0) {
            console.log('❌ ERRORS:');
            result.errors.forEach(e => console.log(`   - ${e}`));
            console.log('');
        }

        if (result.isValid && result.warnings.length === 0) {
            console.log('✅ All configurations are valid!\n');
        } else if (result.isValid) {
            console.log('✅ No critical errors found.\n');
        }

        console.log('==========================================\n');

        return result;
    }
}

function validateConfig() {
    const validator = new ConfigValidator();
    return validator.printResults();
}

module.exports = { ConfigValidator, validateConfig };
