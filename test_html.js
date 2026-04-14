const fs = require('fs');
const html = fs.readFileSync('crex_html.html', 'utf8');

// Use a regex to extract inner texts that might be commentary.
// We are scraping text between > and <
const matches = html.match(/>([^<]+)</g);
if (matches) {
    const texts = matches.map(m => m.substring(1, m.length - 1).trim()).filter(Boolean);
    const commLines = texts.filter(t => 
        t.length > 20 && 
        t.length < 350 && 
        t.split('\n').length <= 3 && 
        t.includes(' to ') && 
        !t.includes('Grievance') && 
        !t.includes('Refund') && 
        !t.includes('CREX') && 
        (t.includes('.') || t.includes('!'))
    );
    console.log('Found:', commLines.slice(0, 3));
} else {
    console.log('No matches');
}
