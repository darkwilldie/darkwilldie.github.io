const fs = require('node:fs');
const path = require('node:path');
const yaml = require('js-yaml');
const { Permalink } = require('hexo-util');

const root = path.resolve(__dirname, '..');
const postsDir = path.join(root, 'source', '_posts');
const config = yaml.load(fs.readFileSync(path.join(root, '_config.yml'), 'utf8'), { schema: yaml.JSON_SCHEMA });
const categories = new Set(['biology', 'development', 'diary', 'education', 'machine-learning', 'math', 'tools']);
// Update this list deliberately when a new tag becomes part of the blog's vocabulary.
const knownTags = new Set([
    'admissions', 'blazor', 'calculus', 'conda', 'deep-learning', 'dotnet',
    'git', 'hexo', 'linear-algebra', 'loss-function', 'package-manager',
    'probability-theory', 'proxy', 'python', 'r', 'shell', 'ssh',
    'table-of-contents', 'thesis', 'video', 'vscode', 'windows'
]);
const errors = [];
const warnings = [];
const routes = new Map();
const filenameRule = new Permalink(config.new_post_name.replace(/\.[^.\/]+$/, ''));
const routeRule = new Permalink(config.permalink);

function* markdownFiles(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name.startsWith('.')) continue;
        const file = path.join(dir, entry.name);
        if (entry.isDirectory()) yield* markdownFiles(file);
        else if (entry.isFile() && /\.md$/i.test(entry.name)) yield file;
    }
}

function dateParts(value) {
    if (typeof value !== 'string') return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}):(\d{2}))?$/.exec(value);
    if (!match) return null;
    const [, year, month, day, hour = '00', minute = '00', second = '00'] = match;
    const date = new Date(Date.UTC(+year, +month - 1, +day, +hour, +minute, +second));
    if (date.getUTCFullYear() !== +year || date.getUTCMonth() + 1 !== +month
        || date.getUTCDate() !== +day || date.getUTCHours() !== +hour
        || date.getUTCMinutes() !== +minute || date.getUTCSeconds() !== +second) return null;
    return { year, month, day, hour, minute, second, i_month: String(+month), i_day: String(+day) };
}

function textLength(body) {
    return body.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]*>/g, '')
        .replace(/[\s#*_\x60>\-]/g, '').length;
}

let count = 0;
for (const file of markdownFiles(postsDir)) {
    count++;
    const name = path.relative(postsDir, file).split(path.sep).join('/');
    const source = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
    const match = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(source);
    if (!match) {
        errors.push(name + ': missing or unclosed front matter');
        continue;
    }
    let meta;
    try {
        meta = yaml.load(match[1], { schema: yaml.JSON_SCHEMA });
    } catch (error) {
        errors.push(name + ': invalid YAML: ' + error.message.split('\n')[0]);
        continue;
    }
    if (!meta || typeof meta !== 'object' || Array.isArray(meta)) {
        errors.push(name + ': front matter must be a mapping');
        continue;
    }
    if (!(typeof meta.title === 'string' || typeof meta.title === 'number') || !String(meta.title).trim()) {
        errors.push(name + ': title is required');
    }
    const date = dateParts(meta.date);
    if (!date) errors.push(name + ': date must be a valid YYYY-MM-DD or YYYY-MM-DD HH:mm:ss');
    if (meta.updated != null && !dateParts(meta.updated)) errors.push(name + ': updated must be a valid date');
    const cats = Array.isArray(meta.categories) ? meta.categories : [meta.categories];
    if (cats.length !== 1 || !categories.has(cats[0])) {
        errors.push(name + ': categories must contain one of ' + [...categories].join(', '));
    }
    const tags = meta.tags == null ? [] : Array.isArray(meta.tags) ? meta.tags : [meta.tags];
    if (tags.some(tag => typeof tag !== 'string' || !tag.trim())) {
        errors.push(name + ': tags must be nonempty strings');
    } else {
        if (new Set(tags).size !== tags.length) errors.push(name + ': duplicate tags');
        for (const tag of tags) if (!knownTags.has(tag)) warnings.push(name + ': new tag ' + tag);
    }
    const body = source.slice(match[0].length);
    const length = textLength(body);
    const hasMedia = /<(?:img|video|audio|iframe|svg)\b[^>]*>/i.test(body);
    if (!length && !hasMedia) errors.push(name + ': body is empty');
    else if (length > 0 && length < 200) warnings.push(name + ': short body (' + length + ' characters)');

    if (date) {
        const stem = name.replace(/\.[^.\/]+$/, '');
        const title = filenameRule.parse(stem)?.title ?? stem;
        const route = typeof meta.permalink === 'string' && meta.permalink
            ? meta.permalink : routeRule.stringify({ ...date, title, post_title: meta.title });
        // Normalize URL escaping and Unicode for paths that resolve to the same output.
        const key = decodeURIComponent(new URL(route, 'https://example.invalid/').pathname)
            .replace(/\/(?:index\.html)?$/, '').normalize('NFC');
        const previous = routes.get(key);
        if (previous) errors.push(name + ': permalink conflicts with ' + previous + ' (' + key + ')');
        else routes.set(key, name);
    }
}
for (const warning of warnings) console.warn('Warning: ' + warning);
for (const error of errors) console.error('Error: ' + error);
console.log('Checked ' + count + ' posts, ' + warnings.length + ' warnings, ' + errors.length + ' errors.');
if (errors.length) process.exitCode = 1;