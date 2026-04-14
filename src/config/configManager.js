const fs = require('fs');
const path = require('path');

const ENV_PATH = path.join(__dirname, '../../.env');

function readEnvFile() {
    try {
        const content = fs.readFileSync(ENV_PATH, 'utf8');
        return content;
    } catch (e) {
        return null;
    }
}

function writeEnvFile(content) {
    try {
        fs.writeFileSync(ENV_PATH, content, 'utf8');
        return true;
    } catch (e) {
        console.error('[ConfigManager] Error writing to .env:', e.message);
        return false;
    }
}

function updateEnvValue(key, newValue) {
    const content = readEnvFile();
    if (!content) {
        console.error('[ConfigManager] Cannot read .env file');
        return false;
    }

    const lines = content.split('\n');
    let updated = false;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith(`${key}=`)) {
            lines[i] = `${key}=${newValue}`;
            updated = true;
            break;
        }
    }

    if (!updated) {
        lines.push(`${key}=${newValue}`);
        updated = true;
    }

    return writeEnvFile(lines.join('\n'));
}

const configManager = {
    changePassword(newPassword) {
        if (!newPassword || newPassword.length < 8) {
            return { success: false, error: 'Password must be at least 8 characters' };
        }
        const success = updateEnvValue('ADMIN_PASSWORD', newPassword);
        if (success) {
            console.log('[ConfigManager] Admin password updated successfully');
            return { success: true };
        }
        return { success: false, error: 'Failed to update password' };
    },

    changeOverlayKey(newKey) {
        if (!newKey || newKey.length < 8) {
            return { success: false, error: 'Key must be at least 8 characters' };
        }
        const success = updateEnvValue('OVERLAY_API_KEY', newKey);
        if (success) {
            console.log('[ConfigManager] Overlay API key updated successfully');
            return { success: true };
        }
        return { success: false, error: 'Failed to update overlay key' };
    },

    getCurrentAdminPassword() {
        const content = readEnvFile();
        if (!content) return null;
        const match = content.match(/ADMIN_PASSWORD=(.+)/);
        return match ? match[1] : null;
    }
};

module.exports = configManager;
