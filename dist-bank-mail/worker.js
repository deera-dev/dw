// node_modules/.pnpm/postal-mime@4.3.0/node_modules/postal-mime/dist/esm/decode-strings.js
var textEncoder = new TextEncoder();
/** SP or HTAB, the only whitespace RFC 5322 and RFC 2045 give a meaning to in a line */
var isWsp = (c) => c === 32 || c === 9;
var base64Chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
var base64Lookup = /* @__PURE__ */ new Uint8Array(256);
for (let i = 0; i < 64; i++) base64Lookup[base64Chars.charCodeAt(i)] = i;
function decodeBase64(base64) {
	let len = base64.length;
	while (len > 0 && base64.charAt(len - 1) === "=") len--;
	if (len % 4 === 1) len--;
	const remainder = len % 4;
	const bufferLength = Math.floor(len / 4) * 3 + (remainder ? remainder - 1 : 0);
	const arrayBuffer = new ArrayBuffer(bufferLength);
	const bytes = new Uint8Array(arrayBuffer);
	let p = 0;
	for (let i = 0; i < len; i += 4) {
		let encoded1 = base64Lookup[base64.charCodeAt(i)];
		let encoded2 = base64Lookup[base64.charCodeAt(i + 1)];
		let encoded3 = base64Lookup[base64.charCodeAt(i + 2)];
		let encoded4 = base64Lookup[base64.charCodeAt(i + 3)];
		bytes[p++] = encoded1 << 2 | encoded2 >> 4;
		if (p < bufferLength) bytes[p++] = (encoded2 & 15) << 4 | encoded3 >> 2;
		if (p < bufferLength) bytes[p++] = (encoded3 & 3) << 6 | encoded4 & 63;
	}
	return arrayBuffer;
}
var charsetAliases = /* @__PURE__ */ new Map([
	["iso88598i", "iso-8859-8"],
	["iso88598e", "iso-8859-8"],
	["shiftjis", "shift_jis"],
	["windows31j", "shift_jis"],
	["mskanji", "shift_jis"],
	["eucjp", "euc-jp"],
	["iso2022jp", "iso-2022-jp"],
	["iso2022jp1", "iso-2022-jp"],
	["iso2022jp2", "iso-2022-jp"],
	["junet", "iso-2022-jp"],
	["euckr", "euc-kr"],
	["uhc", "euc-kr"],
	["tis620", "windows-874"]
]);
var codePageAliases = /* @__PURE__ */ new Map([
	["932", "shift_jis"],
	["936", "gbk"],
	["949", "euc-kr"],
	["950", "big5"],
	["874", "windows-874"],
	["51932", "euc-jp"],
	["50220", "iso-2022-jp"],
	["50221", "iso-2022-jp"],
	["50222", "iso-2022-jp"]
]);
var codePagePattern = /^(?:cp|windows|ms|ibm)(\d+)$/;
function normalizeCharset(charset) {
	return charset.replace(/^(?:x-ms-|x-|cs)/, "").replace(/[\s._-]+/g, "");
}
var ENCODING_LABELS = new Set([
	"unicode-1-1-utf-8 unicode11utf8 unicode20utf8 utf-8 utf8 x-unicode20utf8",
	"866 cp866 csibm866 ibm866",
	"csisolatin2 iso-8859-2 iso-ir-101 iso8859-2 iso88592 iso_8859-2 iso_8859-2:1987 l2 latin2",
	"csisolatin3 iso-8859-3 iso-ir-109 iso8859-3 iso88593 iso_8859-3 iso_8859-3:1988 l3 latin3",
	"csisolatin4 iso-8859-4 iso-ir-110 iso8859-4 iso88594 iso_8859-4 iso_8859-4:1988 l4 latin4",
	"csisolatincyrillic cyrillic iso-8859-5 iso-ir-144 iso8859-5 iso88595 iso_8859-5 iso_8859-5:1988",
	"arabic asmo-708 csiso88596e csiso88596i csisolatinarabic ecma-114 iso-8859-6 iso-8859-6-e",
	"iso-8859-6-i iso-ir-127 iso8859-6 iso88596 iso_8859-6 iso_8859-6:1987",
	"csisolatingreek ecma-118 elot_928 greek greek8 iso-8859-7 iso-ir-126 iso8859-7 iso88597 iso_8859-7",
	"iso_8859-7:1987 sun_eu_greek",
	"csiso88598e csisolatinhebrew hebrew iso-8859-8 iso-8859-8-e iso-ir-138 iso8859-8 iso88598 iso_8859-8",
	"iso_8859-8:1988 visual",
	"csiso88598i iso-8859-8-i logical",
	"csisolatin6 iso-8859-10 iso-ir-157 iso8859-10 iso885910 l6 latin6",
	"iso-8859-13 iso8859-13 iso885913",
	"iso-8859-14 iso8859-14 iso885914",
	"csisolatin9 iso-8859-15 iso8859-15 iso885915 iso_8859-15 l9",
	"iso-8859-16",
	"cskoi8r koi koi8 koi8-r koi8_r",
	"koi8-ru koi8-u",
	"csmacintosh mac macintosh x-mac-roman",
	"dos-874 iso-8859-11 iso8859-11 iso885911 tis-620 windows-874",
	"cp1250 windows-1250 x-cp1250",
	"cp1251 windows-1251 x-cp1251",
	"ansi_x3.4-1968 ascii cp1252 cp819 csisolatin1 ibm819 iso-8859-1 iso-ir-100 iso8859-1 iso88591",
	"iso_8859-1 iso_8859-1:1987 l1 latin1 us-ascii windows-1252 x-cp1252",
	"cp1253 windows-1253 x-cp1253",
	"cp1254 csisolatin5 iso-8859-9 iso-ir-148 iso8859-9 iso88599 iso_8859-9 iso_8859-9:1989 l5 latin5",
	"windows-1254 x-cp1254",
	"cp1255 windows-1255 x-cp1255",
	"cp1256 windows-1256 x-cp1256",
	"cp1257 windows-1257 x-cp1257",
	"cp1258 windows-1258 x-cp1258",
	"x-mac-cyrillic x-mac-ukrainian",
	"chinese csgb2312 csiso58gb231280 gb2312 gb_2312 gb_2312-80 gbk iso-ir-58 x-gbk",
	"gb18030",
	"big5 big5-hkscs cn-big5 csbig5 x-x-big5",
	"cseucpkdfmtjapanese euc-jp x-euc-jp",
	"csiso2022jp iso-2022-jp",
	"csshiftjis ms932 ms_kanji shift-jis shift_jis sjis windows-31j x-sjis",
	"cseuckr csksc56011987 euc-kr iso-ir-149 korean ks_c_5601-1987 ks_c_5601-1989 ksc5601 ksc_5601",
	"windows-949",
	"csiso2022kr hz-gb-2312 iso-2022-cn iso-2022-cn-ext iso-2022-kr replacement",
	"x-user-defined"
].join(" ").split(" "));
var REPLACEMENT_LABELS = /* @__PURE__ */ new Set([
	"csiso2022kr",
	"hz-gb-2312",
	"iso-2022-cn",
	"iso-2022-cn-ext",
	"iso-2022-kr",
	"replacement"
]);
var replacementDecoder = {
	encoding: "replacement",
	decode: (input) => input && input.byteLength ? "�" : ""
};
var UTF16_LABELS = /* @__PURE__ */ new Map([
	["utf-16", "utf-16"],
	["utf16", "utf-16"],
	["utf_16", "utf-16"],
	["utf-16le", "utf-16le"],
	["utf-16be", "utf-16be"]
]);
/**
* The label of the Encoding Standard a charset resolves to, as written or through the
* alias tables, or null when it names no encoding the standard lists
*/
function resolveLabel(charset) {
	charset = (charset || "utf8").trim().toLowerCase();
	if (ENCODING_LABELS.has(charset)) return charset;
	const utf16 = UTF16_LABELS.get(charset);
	if (utf16) return utf16;
	const normalized = normalizeCharset(charset);
	const codePage = normalized.match(codePagePattern);
	const alias = codePage && codePageAliases.get(codePage[1]) || charsetAliases.get(normalized) || normalized;
	return ENCODING_LABELS.has(alias) ? alias : null;
}
var decoders = /* @__PURE__ */ new Map();
function tryDecoder(label) {
	if (REPLACEMENT_LABELS.has(label)) return replacementDecoder;
	let decoder = decoders.get(label);
	if (decoder === void 0) {
		decoder = null;
		try {
			decoder = new TextDecoder(label);
		} catch {}
		decoders.set(label, decoder);
	}
	return decoder;
}
var utf8Decoder = new TextDecoder();
/**
* Finds the decoder for a charset label, or null when the runtime has no encoding for it
*/
function findDecoder(charset) {
	const label = resolveLabel(charset);
	return label ? tryDecoder(label) : null;
}
function getDecoder(charset) {
	return findDecoder(charset) || tryDecoder("windows-1252") || utf8Decoder;
}
var UTF16_ENCODINGS = /* @__PURE__ */ new Set(["utf-16le", "utf-16be"]);
var UTF16_UNORDERED_LABELS = /* @__PURE__ */ new Set(["utf-16"]);
/**
* The byte order a UTF-16 byte order mark at the start of the bytes names, or null without one
*/
function bomByteOrder(bytes) {
	if (bytes[0] === 254 && bytes[1] === 255) return "utf-16be";
	if (bytes[0] === 255 && bytes[1] === 254) return "utf-16le";
	return null;
}
/**
* Whether the bytes are well formed UTF-8. A scan rather than a fatal TextDecoder, since
* the exception one throws costs more than the decode itself and a message decides how
* many lines throw it.
*/
function isUtf8(bytes) {
	for (let i = 0; i < bytes.length;) {
		const lead = bytes[i];
		if (lead < 128) {
			i++;
			continue;
		}
		let count;
		if (lead >= 194 && lead <= 223) count = 1;
		else if (lead >= 224 && lead <= 239) count = 2;
		else if (lead >= 240 && lead <= 244) count = 3;
		else return false;
		if (i + count >= bytes.length) return false;
		const second = bytes[i + 1];
		if (second < (lead === 224 ? 160 : lead === 240 ? 144 : 128) || second > (lead === 237 ? 159 : lead === 244 ? 143 : 191)) return false;
		for (let k = 2; k <= count; k++) if ((bytes[i + k] & 192) !== 128) return false;
		i += count + 1;
	}
	return true;
}
/**
* Decodes bytes whose encoding is not known: as UTF-8 when they are well formed UTF-8, as
* windows-1252 otherwise.
*
* A message that declares no charset, or one the runtime has never heard of, usually
* predates RFC 6532 or comes from a generator that never heard of it either, and its 8-bit
* bytes are a legacy single byte encoding far more often than broken UTF-8. windows-1252
* is the fallback the WHATWG Encoding Standard prescribes and what a mail client's default
* charset amounts to, and it reads such text rather than filling it with replacement
* characters.
*
* @param bytes Bytes to decode
* @param utf8 The UTF-8 decoder to use, header lines bring one that keeps a BOM
* @return Decoded text
*/
function decodeUtf8OrWindows1252(bytes, utf8 = utf8Decoder) {
	const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
	return isUtf8(view) ? utf8.decode(view) : getDecoder("windows-1252").decode(view);
}
/**
* Decodes bytes in a named charset. A label the runtime does not know is no charset at
* all, see decodeUtf8OrWindows1252.
*
* @param bytes Bytes to decode
* @param charset Charset label
* @return Decoded text
*/
function decodeCharset(bytes, charset) {
	const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
	const label = resolveLabel(charset);
	let decoder = label ? tryDecoder(label) : null;
	if (label && UTF16_UNORDERED_LABELS.has(label)) {
		const order = bomByteOrder(view);
		decoder = order && tryDecoder(order) || decoder;
	}
	return decoder ? decoder.decode(view) : decodeUtf8OrWindows1252(view);
}
var META_PRESCAN_BYTES = 1024;
var CHARSET_ATTRIBUTE = /charset\s*=\s*["']?\s*([^\s"';>]+)/;
function sniffHtmlCharset(bytes) {
	const head = utf8Decoder.decode(bytes.subarray(0, META_PRESCAN_BYTES)).toLowerCase();
	let pos = 0;
	while ((pos = head.indexOf("<meta", pos)) >= 0) {
		let end = head.indexOf(">", pos);
		if (end < 0) end = head.length;
		const match = CHARSET_ATTRIBUTE.exec(head.slice(pos, end));
		if (match) return match[1];
		pos = end;
	}
	return null;
}
/**
* Decodes the bytes of a text part: in the declared charset, otherwise in the one an html
* part names for itself, otherwise as UTF-8 or windows-1252 depending on what the bytes
* turn out to be, see decodeUtf8OrWindows1252.
*
* @param bytes Decoded body of the part
* @param charset The charset parameter of the Content-Type, if any
* @param html Whether the part is html, which may name its own charset
* @return The text of the part
*/
function decodeText(bytes, charset, html) {
	const view = new Uint8Array(bytes);
	if (charset) return decodeCharset(view, charset);
	const sniffed = html ? sniffHtmlCharset(view) : null;
	const decoder = sniffed ? findDecoder(sniffed) : null;
	if (!decoder || UTF16_ENCODINGS.has(decoder.encoding)) return decodeUtf8OrWindows1252(view);
	return (decoder.encoding === "x-user-defined" ? getDecoder("windows-1252") : decoder).decode(view);
}
/**
* Converts a Blob into an ArrayBuffer
* @param blob Blob to convert
* @returns Converted value
*/
async function blobToArrayBuffer(blob) {
	if ("arrayBuffer" in blob) return await blob.arrayBuffer();
	const fr = new FileReader();
	return new Promise((resolve, reject) => {
		fr.onload = () => {
			resolve(fr.result);
		};
		fr.onerror = () => {
			reject(fr.error);
		};
		fr.readAsArrayBuffer(blob);
	});
}
/**
* Numeric value of an ASCII hex digit
*
* @param c Byte to read
* @return Value 0-15, or -1 if the byte is not a hex digit
*/
function hexNibble(c) {
	if (c >= 48 && c <= 57) return c - 48;
	if (c >= 97 && c <= 102) return c - 97 + 10;
	if (c >= 65 && c <= 70) return c - 65 + 10;
	return -1;
}
/**
* Folds the line breaks of a header value into spaces.
*
* A header value holds no line breaks. The raw value is folded when the headers are
* processed, see processHeaders in mime-node.ts, an RFC 2047 encoded word is folded as it
* is decoded, and an RFC 2231 filename is folded where the attachment is built. Otherwise a
* decoded name, subject or filename written into a header of an outgoing message by the
* consumer ends the header early and starts another one with the rest of the value.
*
* The RFC 2231 percent decoder itself does not fold: it also produces the boundary, and a
* boundary holding a line break can never match a line. That has to stay so, or a message
* that has no parts for every other parser would have them here.
*
* @param str Header value
* @return The value with every run of CR and LF replaced by a space
*/
function foldLineBreaks(str) {
	return str.replace(/[\r\n]+/g, " ");
}
/**
* Decode a complete mime word encoded string
*
* @param charset Character set of the encoded word
* @param encoding `Q` or `B`
* @param str Mime word encoded string
* @return Decoded unicode string
*/
function decodeWord(charset, encoding, str) {
	let splitPos = charset.indexOf("*");
	if (splitPos >= 0) charset = charset.slice(0, splitPos);
	encoding = encoding.toUpperCase();
	let byteStr;
	if (encoding === "Q") {
		str = str.replace(/=\s+([0-9a-fA-F])/g, "=$1").replace(/[_\s]/g, " ");
		let buf = textEncoder.encode(str);
		let encodedBytes = [];
		for (let i = 0, len = buf.length; i < len; i++) {
			let c = buf[i];
			if (i <= len - 2 && c === 61) {
				let high = hexNibble(buf[i + 1]);
				let low = hexNibble(buf[i + 2]);
				if (high >= 0 && low >= 0) {
					encodedBytes.push(high << 4 | low);
					i += 2;
					continue;
				}
			}
			encodedBytes.push(c);
		}
		byteStr = new ArrayBuffer(encodedBytes.length);
		let dataView = new DataView(byteStr);
		for (let i = 0, len = encodedBytes.length; i < len; i++) dataView.setUint8(i, encodedBytes[i]);
	} else if (encoding === "B") byteStr = decodeBase64(str.replace(/[^a-zA-Z0-9\+\/=]+/g, ""));
	else byteStr = textEncoder.encode(str);
	return foldLineBreaks(decodeCharset(byteStr, charset));
}
var ENCODED_WORD_PATTERN = "=\\?([^?\\s]+)\\?([QqBb])\\?([^?]*)\\?=";
var ENCODED_WORD_REGEX = new RegExp(ENCODED_WORD_PATTERN, "g");
var WORD_SEPARATOR_REGEX = /^[ \t\r\n]+$/;
var ENCODED_WORDS_ONLY_REGEX = new RegExp(`^(?:${ENCODED_WORD_PATTERN}\\s*)+$`);
/**
* Checks whether a string is nothing but RFC 2047 encoded words. Kept next to the grammar
* it depends on, so the pattern has a single definition.
*
* @param str String to check
* @return true if the string holds encoded words and nothing else
*/
function isEncodedWordsOnly(str) {
	return ENCODED_WORDS_ONLY_REGEX.test(str);
}
/**
* Splits a string into encoded words and the literal text around them.
*
* Working on a token list rather than marking joinable words with an in band sentinel
* means the input can not contain the marker, which previously let a sender delete text
* from a subject or a display name by writing the marker into the header themselves.
*
* @param str String to split
* @return Array of `{text}` and `{charset, encoding, encodedText}` tokens
*/
function splitEncodedWords(str) {
	const tokens = [];
	ENCODED_WORD_REGEX.lastIndex = 0;
	let pos = 0;
	let match;
	while (match = ENCODED_WORD_REGEX.exec(str)) {
		if (match.index > pos) tokens.push({ text: str.substring(pos, match.index) });
		tokens.push({
			charset: match[1],
			encoding: match[2],
			encodedText: match[3]
		});
		pos = match.index + match[0].length;
	}
	if (pos < str.length) tokens.push({ text: str.substring(pos) });
	return tokens;
}
/**
* Checks if two adjacent encoded words may be decoded as a single unit. A multi byte
* character is often split across two words, so the bytes have to be concatenated before
* they are decoded. Base64 additionally needs the left chunk to end on a group boundary,
* otherwise the concatenation shifts every byte that follows.
*/
function canJoinWords(left, right) {
	const encoding = left.encoding.toUpperCase();
	if (left.charset !== right.charset || encoding !== right.encoding.toUpperCase()) return false;
	if (encoding === "B") return left.encodedText.length % 4 === 0 && !left.padded;
	return true;
}
/**
* Decodes a token list into a string, optionally merging adjacent encoded words.
*
* @param tokens Tokens from splitEncodedWords
* @param joinWords Whether adjacent encoded words may be decoded as one unit
* @return Decoded string
*/
function renderTokens(tokens, joinWords) {
	let result = "";
	let pending = null;
	for (let i = 0; i < tokens.length; i++) {
		const token = tokens[i];
		if (token.text !== void 0) {
			const nextToken = tokens[i + 1];
			if (pending && nextToken && nextToken.text === void 0 && WORD_SEPARATOR_REGEX.test(token.text)) continue;
			if (pending) {
				result += decodeWord(pending.charset, pending.encoding, pending.encodedText);
				pending = null;
			}
			result += token.text;
			continue;
		}
		if (pending && joinWords && canJoinWords(pending, token)) {
			pending.encodedText += token.encodedText;
			pending.padded = token.encodedText.endsWith("=");
			continue;
		}
		if (pending) result += decodeWord(pending.charset, pending.encoding, pending.encodedText);
		pending = {
			charset: token.charset,
			encoding: token.encoding,
			encodedText: token.encodedText,
			padded: token.encodedText.endsWith("=")
		};
	}
	if (pending) result += decodeWord(pending.charset, pending.encoding, pending.encodedText);
	return result;
}
/**
* Decodes RFC 2047 encoded words in a string
*
* @param str String that may contain encoded words
* @return Unicode string with every encoded word decoded
*/
function decodeWords(str) {
	const tokens = splitEncodedWords((str || "").toString());
	const result = renderTokens(tokens, true);
	return result.indexOf("�") < 0 ? result : renderTokens(tokens, false);
}
function decodeURIComponentWithCharset(encodedStr, charset) {
	charset = charset || "utf-8";
	let encodedBytes = [];
	for (let i = 0; i < encodedStr.length; i++) {
		let c = encodedStr.charAt(i);
		const high = c === "%" ? hexNibble(encodedStr.charCodeAt(i + 1)) : -1;
		const low = high >= 0 ? hexNibble(encodedStr.charCodeAt(i + 2)) : -1;
		if (low >= 0) {
			encodedBytes.push(high << 4 | low);
			i += 2;
		} else if (c.charCodeAt(0) > 126) {
			const bytes = textEncoder.encode(c);
			for (let j = 0; j < bytes.length; j++) encodedBytes.push(bytes[j]);
		} else encodedBytes.push(c.charCodeAt(0));
	}
	const byteStr = new ArrayBuffer(encodedBytes.length);
	const dataView = new DataView(byteStr);
	for (let i = 0, len = encodedBytes.length; i < len; i++) dataView.setUint8(i, encodedBytes[i]);
	return decodeCharset(byteStr, charset);
}
function decodeParameterValueContinuations(header) {
	let paramKeys = /* @__PURE__ */ new Map();
	Object.keys(header.params).forEach((key) => {
		let match = key.match(/\*((\d+)\*?)?$/);
		if (!match) return;
		let actualKey = key.slice(0, match.index).toLowerCase();
		let nr = Number(match[2]) || 0;
		let paramVal = paramKeys.get(actualKey);
		if (!paramVal) {
			paramVal = {
				charset: null,
				values: []
			};
			paramKeys.set(actualKey, paramVal);
		}
		let value = header.params[key];
		let encoded = match[0].charAt(match[0].length - 1) === "*";
		if (nr === 0 && encoded && (match = value.match(/^([^']*)'[^']*'(.*)$/))) {
			paramVal.charset = match[1] || "utf-8";
			value = match[2];
		}
		paramVal.values.push({
			nr,
			value,
			encoded
		});
		delete header.params[key];
	});
	paramKeys.forEach((paramVal, key) => {
		if (Object.prototype.hasOwnProperty.call(header.params, key)) return;
		let result = "";
		let pending = "";
		for (let part of paramVal.values.sort((a, b) => a.nr - b.nr)) {
			if (part.encoded) {
				pending += part.value;
				continue;
			}
			if (pending) {
				result += decodeURIComponentWithCharset(pending, paramVal.charset);
				pending = "";
			}
			result += part.value;
		}
		if (pending) result += decodeURIComponentWithCharset(pending, paramVal.charset);
		header.params[key] = result;
	});
}
// node_modules/.pnpm/postal-mime@4.3.0/node_modules/postal-mime/dist/esm/pass-through-decoder.js
var PassThroughDecoder = class {
	constructor() {
		this.chunks = [];
		this.runBuffer = null;
		this.runStart = 0;
		this.runEnd = 0;
		this.pendingLineBreak = null;
	}
	continuesRun(bytes) {
		return bytes.buffer === this.runBuffer && bytes.byteOffset === this.runEnd;
	}
	flushRun() {
		if (this.runBuffer && this.runEnd > this.runStart) this.chunks.push(new Uint8Array(this.runBuffer, this.runStart, this.runEnd - this.runStart));
		this.runBuffer = null;
	}
	update(line, lineBreak) {
		const pending = this.pendingLineBreak;
		if (pending && this.continuesRun(pending) && line.buffer === this.runBuffer && line.byteOffset === this.runEnd + pending.byteLength) this.runEnd = line.byteOffset + line.byteLength;
		else {
			this.flushRun();
			if (pending) this.chunks.push(pending);
			this.runBuffer = line.buffer;
			this.runStart = line.byteOffset;
			this.runEnd = line.byteOffset + line.byteLength;
		}
		this.pendingLineBreak = lineBreak;
	}
	finalize(boundaryEnded = false) {
		const pending = this.pendingLineBreak;
		if (!boundaryEnded && pending) {
			if (this.continuesRun(pending)) this.runEnd += pending.byteLength;
			else {
				this.flushRun();
				this.chunks.push(pending);
			}
		}
		this.flushRun();
		return blobToArrayBuffer(new Blob(this.chunks, { type: "application/octet-stream" }));
	}
};
// node_modules/.pnpm/postal-mime@4.3.0/node_modules/postal-mime/dist/esm/chunk-writer.js
/**
* Collects decoded content in fixed size chunks, so memory follows the number of bytes
* written rather than the number of writes. Decoders that write many short runs, such as
* a quoted-printable line or a base64 body that pads every line, would otherwise hold a
* buffer per run.
*/
var ChunkWriter = class {
	constructor(maxChunkSize = 102400) {
		this.maxChunkSize = maxChunkSize;
		this.buffer = null;
		this.bufferPos = 0;
		this.chunks = [];
	}
	writeByte(byte) {
		if (!this.buffer || this.bufferPos >= this.buffer.length) {
			this.flush();
			this.buffer ??= new Uint8Array(this.maxChunkSize);
		}
		this.buffer[this.bufferPos++] = byte;
	}
	writeBytes(bytes, start = 0, end = bytes.length) {
		while (start < end) {
			if (!this.buffer || this.bufferPos >= this.buffer.length) {
				this.flush();
				this.buffer ??= new Uint8Array(this.maxChunkSize);
			}
			const count = Math.min(end - start, this.buffer.length - this.bufferPos);
			this.buffer.set(bytes.subarray(start, start + count), this.bufferPos);
			this.bufferPos += count;
			start += count;
		}
	}
	/**
	* Keeps a buffer the caller hands over and will not touch again. A large one is kept as
	* a chunk of its own instead of being copied, a small one is copied like any other write.
	*/
	append(bytes) {
		if (bytes.length >= this.maxChunkSize / 2) {
			this.flush();
			this.chunks.push(bytes);
		} else this.writeBytes(bytes);
	}
	flush() {
		if (this.buffer && this.bufferPos) {
			this.chunks.push(this.buffer.slice(0, this.bufferPos));
			this.bufferPos = 0;
		}
	}
	finalize() {
		this.flush();
		return blobToArrayBuffer(new Blob(this.chunks, { type: "application/octet-stream" }));
	}
};
// node_modules/.pnpm/postal-mime@4.3.0/node_modules/postal-mime/dist/esm/base64-decoder.js
var Base64Decoder = class {
	constructor(opts) {
		opts = opts || {};
		this.decoder = opts.decoder || new TextDecoder();
		this.maxChunkSize = 102400;
		this.output = new ChunkWriter();
		this.remainder = "";
	}
	pushChunk(base64Str) {
		if (base64Str.length) this.output.append(new Uint8Array(decodeBase64(base64Str)));
	}
	flushRemainder() {
		this.pushChunk(this.remainder);
		this.remainder = "";
	}
	update(buffer) {
		let str = this.decoder.decode(buffer).replace(/[^a-zA-Z0-9+/=]+/g, "");
		let start = 0;
		let end;
		while ((end = str.indexOf("=", start)) >= 0) {
			this.remainder += str.substring(start, end);
			this.flushRemainder();
			start = end + 1;
		}
		this.remainder += str.substring(start);
		if (this.remainder.length >= this.maxChunkSize) {
			const alignedLength = Math.floor(this.remainder.length / 4) * 4;
			this.pushChunk(this.remainder.substring(0, alignedLength));
			this.remainder = this.remainder.substring(alignedLength);
		}
	}
	finalize() {
		this.flushRemainder();
		return this.output.finalize();
	}
};
// node_modules/.pnpm/postal-mime@4.3.0/node_modules/postal-mime/dist/esm/qp-decoder.js
var CHR_EQUALS = 61;
var QPDecoder = class {
	constructor() {
		this.output = new ChunkWriter();
		this.pendingLineBreak = null;
	}
	writeLineBreak() {
		if (this.pendingLineBreak) this.output.writeBytes(this.pendingLineBreak);
	}
	update(line, lineBreak) {
		this.writeLineBreak();
		let len = line.length;
		while (len > 0 && isWsp(line[len - 1])) len--;
		const softBreak = len > 0 && line[len - 1] === CHR_EQUALS;
		if (softBreak) len--;
		let literalStart = 0;
		for (let i = 0; i < len; i++) {
			if (line[i] !== CHR_EQUALS || i + 2 >= len) continue;
			const high = hexNibble(line[i + 1]);
			const low = hexNibble(line[i + 2]);
			if (high < 0 || low < 0) continue;
			this.output.writeBytes(line, literalStart, i);
			this.output.writeByte(high << 4 | low);
			i += 2;
			literalStart = i + 1;
		}
		this.output.writeBytes(line, literalStart, len);
		this.pendingLineBreak = softBreak ? null : lineBreak;
	}
	finalize(boundaryEnded = false) {
		if (!boundaryEnded) this.writeLineBreak();
		return this.output.finalize();
	}
};
// node_modules/.pnpm/postal-mime@4.3.0/node_modules/postal-mime/dist/esm/errors.js
var ERROR_TYPES = {
	EINVALIDOPTION: TypeError,
	EINVALIDINPUT: TypeError,
	EPARSERREUSED: Error,
	EMAXNESTINGDEPTH: Error,
	EMAXHEADERSIZE: Error,
	EMAXPARTCOUNT: Error,
	EMAXFORWARDEDADDRESSES: Error
};
/**
* Creates an error with a code
*
* @param code Error code
* @param message Error message
* @returns The error
*/
function createError(code, message) {
	const error = new ERROR_TYPES[code](message);
	error.code = code;
	return error;
}
// node_modules/.pnpm/postal-mime@4.3.0/node_modules/postal-mime/dist/esm/mime-node.js
var headerDecoder = new TextDecoder("utf-8", { ignoreBOM: true });
var FLOWED_JOIN_INTERVAL = 4096;
var HEADER_LINE_MIN_COST = 64;
var trimWsp = (str) => {
	let start = 0;
	let end = str.length;
	while (start < end && isWsp(str.charCodeAt(start))) start++;
	while (end > start && isWsp(str.charCodeAt(end - 1))) end--;
	return str.slice(start, end);
};
var FIELD_START = /^(?:From |[!-9;-~]*[ \t]*:)/;
var CONTENT_HEADERS = /* @__PURE__ */ new Set([
	"content-type",
	"content-transfer-encoding",
	"content-disposition",
	"content-id",
	"content-description"
]);
var MimeNode = class {
	constructor(options) {
		this.options = options;
		this.postalMime = options.postalMime;
		const limits = this.postalMime.limits;
		this.postalMime.counters.partCount++;
		if (this.postalMime.counters.partCount > limits.maxPartCount) throw createError("EMAXPARTCOUNT", `Maximum MIME part count of ${limits.maxPartCount} parts exceeded`);
		this.childNodes = [];
		this.finalizedChildCount = 0;
		if (options.parentNode) {
			this.parentNode = options.parentNode;
			this.depth = this.parentNode.depth + 1;
			if (this.depth > limits.maxNestingDepth) throw createError("EMAXNESTINGDEPTH", `Maximum MIME nesting depth of ${limits.maxNestingDepth} levels exceeded`);
			options.parentNode.childNodes.push(this);
		} else this.depth = 0;
		this.state = "header";
		this.headerLines = [];
		const defaultContentType = (options.parentMultipartType || null) === "digest" ? "message/rfc822" : "text/plain";
		this.contentType = {
			value: defaultContentType,
			parsed: {
				value: defaultContentType,
				params: {}
			},
			multipart: false
		};
		this.contentTransferEncoding = {
			value: "8bit",
			encoding: ""
		};
		this.contentDisposition = {
			value: "",
			parsed: {
				value: "",
				params: {}
			}
		};
		this.headers = [];
		this.rawHeaderLines = [];
		this.contentDecoder = null;
		this.content = null;
	}
	setupContentDecoder(transferEncoding) {
		if (transferEncoding === "base64") this.contentDecoder = new Base64Decoder();
		else if (transferEncoding === "quoted-printable") this.contentDecoder = new QPDecoder();
		else this.contentDecoder = new PassThroughDecoder();
	}
	async finalize(boundaryEnded = false) {
		if (this.state === "finished") return;
		if (this.state === "header") this.endHeaders();
		this.postalMime.boundaries.remove(this);
		await this.finalizeChildNodes(boundaryEnded);
		this.content = this.contentDecoder ? await this.contentDecoder.finalize(boundaryEnded) : null;
		this.contentDecoder = null;
		this.state = "finished";
	}
	async finalizeChildNodes(boundaryEnded = false) {
		while (this.finalizedChildCount < this.childNodes.length) await this.childNodes[this.finalizedChildCount++].finalize(boundaryEnded);
	}
	stripComments(str) {
		let result = "";
		let depth = 0;
		let escaped = false;
		let inQuote = false;
		let commentStart = -1;
		let inParameterValue = false;
		let runStart = 0;
		const drop = (i) => {
			result += str.slice(runStart, i);
			runStart = i + 1;
		};
		let keptAny = false;
		let endsWithWsp = false;
		const keep = (i) => {
			keptAny = true;
			endsWithWsp = isWsp(str.charCodeAt(i));
		};
		const opensComment = () => !inParameterValue || !keptAny || endsWithWsp;
		for (let i = 0; i < str.length; i++) {
			const chr = str.charAt(i);
			if (escaped) escaped = false;
			else if (chr === "\\") escaped = true;
			else if (chr === "\"" && depth === 0) inQuote = !inQuote;
			else if (!inQuote) {
				if (chr === "(" && opensComment()) {
					if (depth === 0) commentStart = i;
					depth++;
					drop(i);
					continue;
				}
				if (chr === ")" && depth > 0) {
					depth--;
					drop(i);
					continue;
				}
				if (depth === 0) {
					if (chr === "=") inParameterValue = true;
					else if (chr === ";") inParameterValue = false;
				}
			}
			if (depth === 0) keep(i);
			else drop(i);
		}
		if (depth === 0) return result + str.slice(runStart);
		return str.indexOf(";", commentStart) < 0 ? result + str.slice(runStart) : str;
	}
	parseStructuredHeader(str) {
		str = this.stripComments(str);
		let response = {
			value: "",
			params: {}
		};
		let key = false;
		let value = "";
		let stage = "value";
		let pendingSpace = "";
		let quoteClosed = false;
		let quote = false;
		let escaped = false;
		let chr;
		const flushSpace = () => {
			if (value.length) value += pendingSpace;
			pendingSpace = "";
		};
		let runStart = -1;
		const closeRun = (end) => {
			if (runStart >= 0) {
				value += str.slice(runStart, end);
				runStart = -1;
			}
		};
		const addChr = (i) => {
			if (runStart < 0) {
				flushSpace();
				runStart = i;
			}
		};
		const takeValue = () => {
			const result = value;
			value = "";
			pendingSpace = "";
			quoteClosed = false;
			return result;
		};
		const storeParam = (name, result) => {
			if (name && !Object.prototype.hasOwnProperty.call(response.params, name)) response.params[name] = result;
		};
		const storeValue = () => {
			const result = takeValue();
			if (key === false) response.value = result;
			else storeParam(key, result);
		};
		const storeEmptyKey = () => {
			storeParam(takeValue().trim().toLowerCase(), "");
		};
		for (let i = 0, len = str.length; i < len; i++) {
			chr = str.charAt(i);
			switch (stage) {
				case "key":
					if (chr === "=") {
						closeRun(i);
						key = takeValue().trim().toLowerCase();
						stage = "value";
						break;
					}
					if (chr === ";") {
						closeRun(i);
						storeEmptyKey();
						break;
					}
					if (runStart < 0) runStart = i;
					break;
				case "value":
					if (quoteClosed && chr !== ";") {
						escaped = false;
						break;
					}
					if (escaped) addChr(i);
					else if (quote && chr === "\\") {
						closeRun(i);
						escaped = true;
						continue;
					} else if (quote && chr === quote) {
						closeRun(i);
						quote = false;
						quoteClosed = true;
					} else if (!quote && chr === "\"") {
						closeRun(i);
						quote = chr;
						flushSpace();
					} else if (!quote && chr === ";") {
						closeRun(i);
						storeValue();
						stage = "key";
					} else if (!quote && (chr === " " || chr === "	")) {
						closeRun(i);
						pendingSpace += chr;
					} else addChr(i);
					escaped = false;
			}
		}
		closeRun(str.length);
		if (stage === "value") storeValue();
		else storeEmptyKey();
		if (response.value) response.value = response.value.toLowerCase();
		decodeParameterValueContinuations(response);
		return response;
	}
	decodeFlowedText(str, delSp) {
		const chunks = [];
		let parts = [];
		let flowed = false;
		let depth = 0;
		for (let lineStart = 0; lineStart <= str.length;) {
			let lineEnd = str.indexOf("\n", lineStart);
			if (lineEnd < 0) lineEnd = str.length;
			const line = str.slice(lineStart, lineEnd);
			let quoteDepth = 0;
			while (line.charCodeAt(quoteDepth) === 62) quoteDepth++;
			const contentStart = line.charCodeAt(quoteDepth) === 32 ? quoteDepth + 1 : quoteDepth;
			const content = line.slice(contentStart);
			const isSignature = content === "-- ";
			if (flowed && quoteDepth === depth && !isSignature) {
				if (delSp) {
					const last = parts[parts.length - 1];
					parts[parts.length - 1] = last.slice(0, -1);
				}
				parts.push(content);
			} else {
				if (lineStart) parts.push("\n");
				parts.push(quoteDepth ? line : content);
			}
			flowed = !isSignature && content.endsWith(" ");
			depth = quoteDepth;
			if (parts.length >= FLOWED_JOIN_INTERVAL) {
				const last = parts.pop();
				chunks.push(parts.join(""));
				parts = [last];
			}
			lineStart = lineEnd + 1;
		}
		chunks.push(parts.join(""));
		return chunks.join("");
	}
	getTextContent() {
		if (!this.content) return "";
		let str = decodeText(this.content, this.contentType.parsed.params.charset, this.contentType.parsed.value === "text/html").replace(/\r\n/g, "\n");
		if (this.contentType.parsed.value === "text/plain" && /^flowed$/i.test(this.contentType.parsed.params.format)) str = this.decodeFlowedText(str, /^yes$/i.test(this.contentType.parsed.params.delsp));
		return str;
	}
	processHeaders() {
		let foldedLines = [];
		for (let line of this.headerLines) if (foldedLines.length && /^[ \t]/.test(line)) foldedLines[foldedLines.length - 1].push(line);
		else foldedLines.push([line]);
		let seenContentHeaders = /* @__PURE__ */ new Set();
		for (let parts of foldedLines) {
			let rawLine = parts.join("\n");
			let sep = rawLine.indexOf(":");
			let rawKey = sep < 0 ? rawLine : rawLine.slice(0, sep);
			this.rawHeaderLines.push({
				key: rawKey.toLowerCase(),
				line: rawLine
			});
			let unfoldedLine = parts.join("");
			sep = unfoldedLine.indexOf(":");
			let key = sep < 0 ? unfoldedLine : unfoldedLine.slice(0, sep);
			let value = sep < 0 ? "" : trimWsp(foldLineBreaks(unfoldedLine.slice(sep + 1)));
			this.headers.push({
				key: key.toLowerCase(),
				originalKey: key,
				value
			});
			const lowerKey = key.toLowerCase();
			if (CONTENT_HEADERS.has(lowerKey) && !seenContentHeaders.has(lowerKey)) {
				seenContentHeaders.add(lowerKey);
				switch (lowerKey) {
					case "content-type":
						this.contentType.value = value;
						break;
					case "content-transfer-encoding":
						this.contentTransferEncoding.value = value;
						break;
					case "content-disposition":
						this.contentDisposition.value = value;
						break;
					case "content-id":
						this.contentId = value;
						break;
					case "content-description": this.contentDescription = value;
				}
			}
		}
		this.contentType.parsed = this.parseStructuredHeader(this.contentType.value);
		this.contentType.multipart = /^multipart\//i.test(this.contentType.parsed.value) ? this.contentType.parsed.value.slice(this.contentType.parsed.value.indexOf("/") + 1) : false;
		let boundary = this.contentType.multipart ? (this.contentType.parsed.params.boundary || "").trimEnd() : "";
		if (/[^\x00-\x7f]/.test(boundary)) boundary = "";
		if (this.contentType.multipart && !boundary) {
			this.contentType.parsed.value = "text/plain";
			this.contentType.multipart = false;
		}
		if (this.contentType.multipart) this.postalMime.boundaries.push(boundary, this);
		this.contentDisposition.parsed = this.parseStructuredHeader(this.contentDisposition.value);
		const disposition = this.contentDisposition.parsed.value;
		const dispositionEnd = disposition.search(/[ \t]/);
		if (dispositionEnd >= 0) this.contentDisposition.parsed.value = disposition.slice(0, dispositionEnd);
		this.contentTransferEncoding.encoding = (this.stripComments(this.contentTransferEncoding.value).toLowerCase().match(/^[ \t]*([\w-]+)/) || ["", ""])[1];
		this.setupContentDecoder(this.contentTransferEncoding.encoding);
		this.headerLines = [];
	}
	endHeaders() {
		this.state = "body";
		this.processHeaders();
	}
	feed(line, lineBreak) {
		switch (this.state) {
			case "header": {
				if (!line.length) {
					this.endHeaders();
					return false;
				}
				this.postalMime.counters.headerSize += Math.max(line.length, HEADER_LINE_MIN_COST);
				const maxHeadersSize = this.postalMime.limits.maxHeadersSize;
				if (this.postalMime.counters.headerSize > maxHeadersSize) throw createError("EMAXHEADERSIZE", `Maximum header size of ${maxHeadersSize} bytes exceeded`);
				const text = decodeUtf8OrWindows1252(line, headerDecoder);
				if (!isWsp(line[0]) && !FIELD_START.test(text)) {
					this.endHeaders();
					return true;
				}
				this.headerLines.push(text);
				break;
			}
			case "body": if (this.contentDecoder) this.contentDecoder.update(line, lineBreak);
		}
		return false;
	}
};
// node_modules/.pnpm/postal-mime@4.3.0/node_modules/postal-mime/dist/esm/boundary-stack.js
var keyDecoder = new TextDecoder("utf-8", { ignoreBOM: true });
/**
* The boundaries of the open multipart parts, indexed by value.
*
* A line is looked up instead of being compared against every open boundary in turn. With a
* scan, a line sharing a long prefix with every boundary of a deeply nested message cost
* the nesting depth times that prefix to reject, so a message of n such lines cost depth
* times its size. A lookup costs the length of the line, whatever the depth.
*/
var BoundaryStack = class {
	constructor() {
		this.byValue = /* @__PURE__ */ new Map();
		this.byNode = /* @__PURE__ */ new Map();
		this.lengths = /* @__PURE__ */ new Map();
		this.nextOrder = 0;
	}
	get size() {
		return this.byNode.size;
	}
	/** Registers the boundary of a multipart node, which must be ASCII and not end in whitespace */
	push(value, node) {
		const boundary = {
			value,
			node,
			order: this.nextOrder++
		};
		const list = this.byValue.get(value);
		if (list) list.push(boundary);
		else this.byValue.set(value, [boundary]);
		this.byNode.set(node, boundary);
		this.lengths.set(value.length, (this.lengths.get(value.length) || 0) + 1);
	}
	/** Removes the boundary of a node, if it registered one */
	remove(node) {
		const boundary = this.byNode.get(node);
		if (!boundary) return;
		this.byNode.delete(node);
		const list = this.byValue.get(boundary.value);
		if (list.length === 1) this.byValue.delete(boundary.value);
		else list.splice(list.indexOf(boundary), 1);
		const count = this.lengths.get(boundary.value.length) - 1;
		if (count) this.lengths.set(boundary.value.length, count);
		else this.lengths.delete(boundary.value.length);
	}
	/**
	* Finds the boundary a line delimits or terminates: `--` and the boundary, optionally
	* `--`, then optional whitespace (RFC 2046 5.1.1). When the line matches more than one
	* open boundary, the outermost wins: a boundary may not appear inside the parts it
	* delimits, and when a nested multipart declares the boundary of an ancestor anyway, or
	* one that the ancestor's terminator matches, the ancestor's delimiter is the one every
	* other parser reads the line as. Reading it as the nested one instead gave the nested
	* multipart parts, and an attachment after the ancestor's terminator, that Python and
	* Go leave in the epilogue.
	*/
	match(line) {
		if (!this.byNode.size || line.length <= 2 || line[0] !== 45 || line[1] !== 45) return null;
		let end = line.length;
		while (end > 2 && isWsp(line[end - 1])) end--;
		const delimiter = this.find(line, end);
		const terminator = end - 2 >= 2 && line[end - 1] === 45 && line[end - 2] === 45 ? this.find(line, end - 2) : null;
		if (terminator && (!delimiter || terminator.order < delimiter.order)) return {
			node: terminator.node,
			isTerminator: true
		};
		return delimiter ? {
			node: delimiter.node,
			isTerminator: false
		} : null;
	}
	find(line, end) {
		if (!this.lengths.has(end - 2)) return null;
		const list = this.byValue.get(keyDecoder.decode(line.subarray(2, end)));
		return list ? list[0] : null;
	}
};
// node_modules/.pnpm/postal-mime@4.3.0/node_modules/postal-mime/dist/esm/html-entities.js
var htmlEntities = {
	"&AElig": "Æ",
	"&AElig;": "Æ",
	"&AMP": "&",
	"&AMP;": "&",
	"&Aacute": "Á",
	"&Aacute;": "Á",
	"&Abreve;": "Ă",
	"&Acirc": "Â",
	"&Acirc;": "Â",
	"&Acy;": "А",
	"&Afr;": "𝔄",
	"&Agrave": "À",
	"&Agrave;": "À",
	"&Alpha;": "Α",
	"&Amacr;": "Ā",
	"&And;": "⩓",
	"&Aogon;": "Ą",
	"&Aopf;": "𝔸",
	"&ApplyFunction;": "⁡",
	"&Aring": "Å",
	"&Aring;": "Å",
	"&Ascr;": "𝒜",
	"&Assign;": "≔",
	"&Atilde": "Ã",
	"&Atilde;": "Ã",
	"&Auml": "Ä",
	"&Auml;": "Ä",
	"&Backslash;": "∖",
	"&Barv;": "⫧",
	"&Barwed;": "⌆",
	"&Bcy;": "Б",
	"&Because;": "∵",
	"&Bernoullis;": "ℬ",
	"&Beta;": "Β",
	"&Bfr;": "𝔅",
	"&Bopf;": "𝔹",
	"&Breve;": "˘",
	"&Bscr;": "ℬ",
	"&Bumpeq;": "≎",
	"&CHcy;": "Ч",
	"&COPY": "©",
	"&COPY;": "©",
	"&Cacute;": "Ć",
	"&Cap;": "⋒",
	"&CapitalDifferentialD;": "ⅅ",
	"&Cayleys;": "ℭ",
	"&Ccaron;": "Č",
	"&Ccedil": "Ç",
	"&Ccedil;": "Ç",
	"&Ccirc;": "Ĉ",
	"&Cconint;": "∰",
	"&Cdot;": "Ċ",
	"&Cedilla;": "¸",
	"&CenterDot;": "·",
	"&Cfr;": "ℭ",
	"&Chi;": "Χ",
	"&CircleDot;": "⊙",
	"&CircleMinus;": "⊖",
	"&CirclePlus;": "⊕",
	"&CircleTimes;": "⊗",
	"&ClockwiseContourIntegral;": "∲",
	"&CloseCurlyDoubleQuote;": "”",
	"&CloseCurlyQuote;": "’",
	"&Colon;": "∷",
	"&Colone;": "⩴",
	"&Congruent;": "≡",
	"&Conint;": "∯",
	"&ContourIntegral;": "∮",
	"&Copf;": "ℂ",
	"&Coproduct;": "∐",
	"&CounterClockwiseContourIntegral;": "∳",
	"&Cross;": "⨯",
	"&Cscr;": "𝒞",
	"&Cup;": "⋓",
	"&CupCap;": "≍",
	"&DD;": "ⅅ",
	"&DDotrahd;": "⤑",
	"&DJcy;": "Ђ",
	"&DScy;": "Ѕ",
	"&DZcy;": "Џ",
	"&Dagger;": "‡",
	"&Darr;": "↡",
	"&Dashv;": "⫤",
	"&Dcaron;": "Ď",
	"&Dcy;": "Д",
	"&Del;": "∇",
	"&Delta;": "Δ",
	"&Dfr;": "𝔇",
	"&DiacriticalAcute;": "´",
	"&DiacriticalDot;": "˙",
	"&DiacriticalDoubleAcute;": "˝",
	"&DiacriticalGrave;": "`",
	"&DiacriticalTilde;": "˜",
	"&Diamond;": "⋄",
	"&DifferentialD;": "ⅆ",
	"&Dopf;": "𝔻",
	"&Dot;": "¨",
	"&DotDot;": "⃜",
	"&DotEqual;": "≐",
	"&DoubleContourIntegral;": "∯",
	"&DoubleDot;": "¨",
	"&DoubleDownArrow;": "⇓",
	"&DoubleLeftArrow;": "⇐",
	"&DoubleLeftRightArrow;": "⇔",
	"&DoubleLeftTee;": "⫤",
	"&DoubleLongLeftArrow;": "⟸",
	"&DoubleLongLeftRightArrow;": "⟺",
	"&DoubleLongRightArrow;": "⟹",
	"&DoubleRightArrow;": "⇒",
	"&DoubleRightTee;": "⊨",
	"&DoubleUpArrow;": "⇑",
	"&DoubleUpDownArrow;": "⇕",
	"&DoubleVerticalBar;": "∥",
	"&DownArrow;": "↓",
	"&DownArrowBar;": "⤓",
	"&DownArrowUpArrow;": "⇵",
	"&DownBreve;": "̑",
	"&DownLeftRightVector;": "⥐",
	"&DownLeftTeeVector;": "⥞",
	"&DownLeftVector;": "↽",
	"&DownLeftVectorBar;": "⥖",
	"&DownRightTeeVector;": "⥟",
	"&DownRightVector;": "⇁",
	"&DownRightVectorBar;": "⥗",
	"&DownTee;": "⊤",
	"&DownTeeArrow;": "↧",
	"&Downarrow;": "⇓",
	"&Dscr;": "𝒟",
	"&Dstrok;": "Đ",
	"&ENG;": "Ŋ",
	"&ETH": "Ð",
	"&ETH;": "Ð",
	"&Eacute": "É",
	"&Eacute;": "É",
	"&Ecaron;": "Ě",
	"&Ecirc": "Ê",
	"&Ecirc;": "Ê",
	"&Ecy;": "Э",
	"&Edot;": "Ė",
	"&Efr;": "𝔈",
	"&Egrave": "È",
	"&Egrave;": "È",
	"&Element;": "∈",
	"&Emacr;": "Ē",
	"&EmptySmallSquare;": "◻",
	"&EmptyVerySmallSquare;": "▫",
	"&Eogon;": "Ę",
	"&Eopf;": "𝔼",
	"&Epsilon;": "Ε",
	"&Equal;": "⩵",
	"&EqualTilde;": "≂",
	"&Equilibrium;": "⇌",
	"&Escr;": "ℰ",
	"&Esim;": "⩳",
	"&Eta;": "Η",
	"&Euml": "Ë",
	"&Euml;": "Ë",
	"&Exists;": "∃",
	"&ExponentialE;": "ⅇ",
	"&Fcy;": "Ф",
	"&Ffr;": "𝔉",
	"&FilledSmallSquare;": "◼",
	"&FilledVerySmallSquare;": "▪",
	"&Fopf;": "𝔽",
	"&ForAll;": "∀",
	"&Fouriertrf;": "ℱ",
	"&Fscr;": "ℱ",
	"&GJcy;": "Ѓ",
	"&GT": ">",
	"&GT;": ">",
	"&Gamma;": "Γ",
	"&Gammad;": "Ϝ",
	"&Gbreve;": "Ğ",
	"&Gcedil;": "Ģ",
	"&Gcirc;": "Ĝ",
	"&Gcy;": "Г",
	"&Gdot;": "Ġ",
	"&Gfr;": "𝔊",
	"&Gg;": "⋙",
	"&Gopf;": "𝔾",
	"&GreaterEqual;": "≥",
	"&GreaterEqualLess;": "⋛",
	"&GreaterFullEqual;": "≧",
	"&GreaterGreater;": "⪢",
	"&GreaterLess;": "≷",
	"&GreaterSlantEqual;": "⩾",
	"&GreaterTilde;": "≳",
	"&Gscr;": "𝒢",
	"&Gt;": "≫",
	"&HARDcy;": "Ъ",
	"&Hacek;": "ˇ",
	"&Hat;": "^",
	"&Hcirc;": "Ĥ",
	"&Hfr;": "ℌ",
	"&HilbertSpace;": "ℋ",
	"&Hopf;": "ℍ",
	"&HorizontalLine;": "─",
	"&Hscr;": "ℋ",
	"&Hstrok;": "Ħ",
	"&HumpDownHump;": "≎",
	"&HumpEqual;": "≏",
	"&IEcy;": "Е",
	"&IJlig;": "Ĳ",
	"&IOcy;": "Ё",
	"&Iacute": "Í",
	"&Iacute;": "Í",
	"&Icirc": "Î",
	"&Icirc;": "Î",
	"&Icy;": "И",
	"&Idot;": "İ",
	"&Ifr;": "ℑ",
	"&Igrave": "Ì",
	"&Igrave;": "Ì",
	"&Im;": "ℑ",
	"&Imacr;": "Ī",
	"&ImaginaryI;": "ⅈ",
	"&Implies;": "⇒",
	"&Int;": "∬",
	"&Integral;": "∫",
	"&Intersection;": "⋂",
	"&InvisibleComma;": "⁣",
	"&InvisibleTimes;": "⁢",
	"&Iogon;": "Į",
	"&Iopf;": "𝕀",
	"&Iota;": "Ι",
	"&Iscr;": "ℐ",
	"&Itilde;": "Ĩ",
	"&Iukcy;": "І",
	"&Iuml": "Ï",
	"&Iuml;": "Ï",
	"&Jcirc;": "Ĵ",
	"&Jcy;": "Й",
	"&Jfr;": "𝔍",
	"&Jopf;": "𝕁",
	"&Jscr;": "𝒥",
	"&Jsercy;": "Ј",
	"&Jukcy;": "Є",
	"&KHcy;": "Х",
	"&KJcy;": "Ќ",
	"&Kappa;": "Κ",
	"&Kcedil;": "Ķ",
	"&Kcy;": "К",
	"&Kfr;": "𝔎",
	"&Kopf;": "𝕂",
	"&Kscr;": "𝒦",
	"&LJcy;": "Љ",
	"&LT": "<",
	"&LT;": "<",
	"&Lacute;": "Ĺ",
	"&Lambda;": "Λ",
	"&Lang;": "⟪",
	"&Laplacetrf;": "ℒ",
	"&Larr;": "↞",
	"&Lcaron;": "Ľ",
	"&Lcedil;": "Ļ",
	"&Lcy;": "Л",
	"&LeftAngleBracket;": "⟨",
	"&LeftArrow;": "←",
	"&LeftArrowBar;": "⇤",
	"&LeftArrowRightArrow;": "⇆",
	"&LeftCeiling;": "⌈",
	"&LeftDoubleBracket;": "⟦",
	"&LeftDownTeeVector;": "⥡",
	"&LeftDownVector;": "⇃",
	"&LeftDownVectorBar;": "⥙",
	"&LeftFloor;": "⌊",
	"&LeftRightArrow;": "↔",
	"&LeftRightVector;": "⥎",
	"&LeftTee;": "⊣",
	"&LeftTeeArrow;": "↤",
	"&LeftTeeVector;": "⥚",
	"&LeftTriangle;": "⊲",
	"&LeftTriangleBar;": "⧏",
	"&LeftTriangleEqual;": "⊴",
	"&LeftUpDownVector;": "⥑",
	"&LeftUpTeeVector;": "⥠",
	"&LeftUpVector;": "↿",
	"&LeftUpVectorBar;": "⥘",
	"&LeftVector;": "↼",
	"&LeftVectorBar;": "⥒",
	"&Leftarrow;": "⇐",
	"&Leftrightarrow;": "⇔",
	"&LessEqualGreater;": "⋚",
	"&LessFullEqual;": "≦",
	"&LessGreater;": "≶",
	"&LessLess;": "⪡",
	"&LessSlantEqual;": "⩽",
	"&LessTilde;": "≲",
	"&Lfr;": "𝔏",
	"&Ll;": "⋘",
	"&Lleftarrow;": "⇚",
	"&Lmidot;": "Ŀ",
	"&LongLeftArrow;": "⟵",
	"&LongLeftRightArrow;": "⟷",
	"&LongRightArrow;": "⟶",
	"&Longleftarrow;": "⟸",
	"&Longleftrightarrow;": "⟺",
	"&Longrightarrow;": "⟹",
	"&Lopf;": "𝕃",
	"&LowerLeftArrow;": "↙",
	"&LowerRightArrow;": "↘",
	"&Lscr;": "ℒ",
	"&Lsh;": "↰",
	"&Lstrok;": "Ł",
	"&Lt;": "≪",
	"&Map;": "⤅",
	"&Mcy;": "М",
	"&MediumSpace;": " ",
	"&Mellintrf;": "ℳ",
	"&Mfr;": "𝔐",
	"&MinusPlus;": "∓",
	"&Mopf;": "𝕄",
	"&Mscr;": "ℳ",
	"&Mu;": "Μ",
	"&NJcy;": "Њ",
	"&Nacute;": "Ń",
	"&Ncaron;": "Ň",
	"&Ncedil;": "Ņ",
	"&Ncy;": "Н",
	"&NegativeMediumSpace;": "​",
	"&NegativeThickSpace;": "​",
	"&NegativeThinSpace;": "​",
	"&NegativeVeryThinSpace;": "​",
	"&NestedGreaterGreater;": "≫",
	"&NestedLessLess;": "≪",
	"&NewLine;": "\n",
	"&Nfr;": "𝔑",
	"&NoBreak;": "⁠",
	"&NonBreakingSpace;": "\xA0",
	"&Nopf;": "ℕ",
	"&Not;": "⫬",
	"&NotCongruent;": "≢",
	"&NotCupCap;": "≭",
	"&NotDoubleVerticalBar;": "∦",
	"&NotElement;": "∉",
	"&NotEqual;": "≠",
	"&NotEqualTilde;": "≂̸",
	"&NotExists;": "∄",
	"&NotGreater;": "≯",
	"&NotGreaterEqual;": "≱",
	"&NotGreaterFullEqual;": "≧̸",
	"&NotGreaterGreater;": "≫̸",
	"&NotGreaterLess;": "≹",
	"&NotGreaterSlantEqual;": "⩾̸",
	"&NotGreaterTilde;": "≵",
	"&NotHumpDownHump;": "≎̸",
	"&NotHumpEqual;": "≏̸",
	"&NotLeftTriangle;": "⋪",
	"&NotLeftTriangleBar;": "⧏̸",
	"&NotLeftTriangleEqual;": "⋬",
	"&NotLess;": "≮",
	"&NotLessEqual;": "≰",
	"&NotLessGreater;": "≸",
	"&NotLessLess;": "≪̸",
	"&NotLessSlantEqual;": "⩽̸",
	"&NotLessTilde;": "≴",
	"&NotNestedGreaterGreater;": "⪢̸",
	"&NotNestedLessLess;": "⪡̸",
	"&NotPrecedes;": "⊀",
	"&NotPrecedesEqual;": "⪯̸",
	"&NotPrecedesSlantEqual;": "⋠",
	"&NotReverseElement;": "∌",
	"&NotRightTriangle;": "⋫",
	"&NotRightTriangleBar;": "⧐̸",
	"&NotRightTriangleEqual;": "⋭",
	"&NotSquareSubset;": "⊏̸",
	"&NotSquareSubsetEqual;": "⋢",
	"&NotSquareSuperset;": "⊐̸",
	"&NotSquareSupersetEqual;": "⋣",
	"&NotSubset;": "⊂⃒",
	"&NotSubsetEqual;": "⊈",
	"&NotSucceeds;": "⊁",
	"&NotSucceedsEqual;": "⪰̸",
	"&NotSucceedsSlantEqual;": "⋡",
	"&NotSucceedsTilde;": "≿̸",
	"&NotSuperset;": "⊃⃒",
	"&NotSupersetEqual;": "⊉",
	"&NotTilde;": "≁",
	"&NotTildeEqual;": "≄",
	"&NotTildeFullEqual;": "≇",
	"&NotTildeTilde;": "≉",
	"&NotVerticalBar;": "∤",
	"&Nscr;": "𝒩",
	"&Ntilde": "Ñ",
	"&Ntilde;": "Ñ",
	"&Nu;": "Ν",
	"&OElig;": "Œ",
	"&Oacute": "Ó",
	"&Oacute;": "Ó",
	"&Ocirc": "Ô",
	"&Ocirc;": "Ô",
	"&Ocy;": "О",
	"&Odblac;": "Ő",
	"&Ofr;": "𝔒",
	"&Ograve": "Ò",
	"&Ograve;": "Ò",
	"&Omacr;": "Ō",
	"&Omega;": "Ω",
	"&Omicron;": "Ο",
	"&Oopf;": "𝕆",
	"&OpenCurlyDoubleQuote;": "“",
	"&OpenCurlyQuote;": "‘",
	"&Or;": "⩔",
	"&Oscr;": "𝒪",
	"&Oslash": "Ø",
	"&Oslash;": "Ø",
	"&Otilde": "Õ",
	"&Otilde;": "Õ",
	"&Otimes;": "⨷",
	"&Ouml": "Ö",
	"&Ouml;": "Ö",
	"&OverBar;": "‾",
	"&OverBrace;": "⏞",
	"&OverBracket;": "⎴",
	"&OverParenthesis;": "⏜",
	"&PartialD;": "∂",
	"&Pcy;": "П",
	"&Pfr;": "𝔓",
	"&Phi;": "Φ",
	"&Pi;": "Π",
	"&PlusMinus;": "±",
	"&Poincareplane;": "ℌ",
	"&Popf;": "ℙ",
	"&Pr;": "⪻",
	"&Precedes;": "≺",
	"&PrecedesEqual;": "⪯",
	"&PrecedesSlantEqual;": "≼",
	"&PrecedesTilde;": "≾",
	"&Prime;": "″",
	"&Product;": "∏",
	"&Proportion;": "∷",
	"&Proportional;": "∝",
	"&Pscr;": "𝒫",
	"&Psi;": "Ψ",
	"&QUOT": "\"",
	"&QUOT;": "\"",
	"&Qfr;": "𝔔",
	"&Qopf;": "ℚ",
	"&Qscr;": "𝒬",
	"&RBarr;": "⤐",
	"&REG": "®",
	"&REG;": "®",
	"&Racute;": "Ŕ",
	"&Rang;": "⟫",
	"&Rarr;": "↠",
	"&Rarrtl;": "⤖",
	"&Rcaron;": "Ř",
	"&Rcedil;": "Ŗ",
	"&Rcy;": "Р",
	"&Re;": "ℜ",
	"&ReverseElement;": "∋",
	"&ReverseEquilibrium;": "⇋",
	"&ReverseUpEquilibrium;": "⥯",
	"&Rfr;": "ℜ",
	"&Rho;": "Ρ",
	"&RightAngleBracket;": "⟩",
	"&RightArrow;": "→",
	"&RightArrowBar;": "⇥",
	"&RightArrowLeftArrow;": "⇄",
	"&RightCeiling;": "⌉",
	"&RightDoubleBracket;": "⟧",
	"&RightDownTeeVector;": "⥝",
	"&RightDownVector;": "⇂",
	"&RightDownVectorBar;": "⥕",
	"&RightFloor;": "⌋",
	"&RightTee;": "⊢",
	"&RightTeeArrow;": "↦",
	"&RightTeeVector;": "⥛",
	"&RightTriangle;": "⊳",
	"&RightTriangleBar;": "⧐",
	"&RightTriangleEqual;": "⊵",
	"&RightUpDownVector;": "⥏",
	"&RightUpTeeVector;": "⥜",
	"&RightUpVector;": "↾",
	"&RightUpVectorBar;": "⥔",
	"&RightVector;": "⇀",
	"&RightVectorBar;": "⥓",
	"&Rightarrow;": "⇒",
	"&Ropf;": "ℝ",
	"&RoundImplies;": "⥰",
	"&Rrightarrow;": "⇛",
	"&Rscr;": "ℛ",
	"&Rsh;": "↱",
	"&RuleDelayed;": "⧴",
	"&SHCHcy;": "Щ",
	"&SHcy;": "Ш",
	"&SOFTcy;": "Ь",
	"&Sacute;": "Ś",
	"&Sc;": "⪼",
	"&Scaron;": "Š",
	"&Scedil;": "Ş",
	"&Scirc;": "Ŝ",
	"&Scy;": "С",
	"&Sfr;": "𝔖",
	"&ShortDownArrow;": "↓",
	"&ShortLeftArrow;": "←",
	"&ShortRightArrow;": "→",
	"&ShortUpArrow;": "↑",
	"&Sigma;": "Σ",
	"&SmallCircle;": "∘",
	"&Sopf;": "𝕊",
	"&Sqrt;": "√",
	"&Square;": "□",
	"&SquareIntersection;": "⊓",
	"&SquareSubset;": "⊏",
	"&SquareSubsetEqual;": "⊑",
	"&SquareSuperset;": "⊐",
	"&SquareSupersetEqual;": "⊒",
	"&SquareUnion;": "⊔",
	"&Sscr;": "𝒮",
	"&Star;": "⋆",
	"&Sub;": "⋐",
	"&Subset;": "⋐",
	"&SubsetEqual;": "⊆",
	"&Succeeds;": "≻",
	"&SucceedsEqual;": "⪰",
	"&SucceedsSlantEqual;": "≽",
	"&SucceedsTilde;": "≿",
	"&SuchThat;": "∋",
	"&Sum;": "∑",
	"&Sup;": "⋑",
	"&Superset;": "⊃",
	"&SupersetEqual;": "⊇",
	"&Supset;": "⋑",
	"&THORN": "Þ",
	"&THORN;": "Þ",
	"&TRADE;": "™",
	"&TSHcy;": "Ћ",
	"&TScy;": "Ц",
	"&Tab;": "	",
	"&Tau;": "Τ",
	"&Tcaron;": "Ť",
	"&Tcedil;": "Ţ",
	"&Tcy;": "Т",
	"&Tfr;": "𝔗",
	"&Therefore;": "∴",
	"&Theta;": "Θ",
	"&ThickSpace;": "  ",
	"&ThinSpace;": " ",
	"&Tilde;": "∼",
	"&TildeEqual;": "≃",
	"&TildeFullEqual;": "≅",
	"&TildeTilde;": "≈",
	"&Topf;": "𝕋",
	"&TripleDot;": "⃛",
	"&Tscr;": "𝒯",
	"&Tstrok;": "Ŧ",
	"&Uacute": "Ú",
	"&Uacute;": "Ú",
	"&Uarr;": "↟",
	"&Uarrocir;": "⥉",
	"&Ubrcy;": "Ў",
	"&Ubreve;": "Ŭ",
	"&Ucirc": "Û",
	"&Ucirc;": "Û",
	"&Ucy;": "У",
	"&Udblac;": "Ű",
	"&Ufr;": "𝔘",
	"&Ugrave": "Ù",
	"&Ugrave;": "Ù",
	"&Umacr;": "Ū",
	"&UnderBar;": "_",
	"&UnderBrace;": "⏟",
	"&UnderBracket;": "⎵",
	"&UnderParenthesis;": "⏝",
	"&Union;": "⋃",
	"&UnionPlus;": "⊎",
	"&Uogon;": "Ų",
	"&Uopf;": "𝕌",
	"&UpArrow;": "↑",
	"&UpArrowBar;": "⤒",
	"&UpArrowDownArrow;": "⇅",
	"&UpDownArrow;": "↕",
	"&UpEquilibrium;": "⥮",
	"&UpTee;": "⊥",
	"&UpTeeArrow;": "↥",
	"&Uparrow;": "⇑",
	"&Updownarrow;": "⇕",
	"&UpperLeftArrow;": "↖",
	"&UpperRightArrow;": "↗",
	"&Upsi;": "ϒ",
	"&Upsilon;": "Υ",
	"&Uring;": "Ů",
	"&Uscr;": "𝒰",
	"&Utilde;": "Ũ",
	"&Uuml": "Ü",
	"&Uuml;": "Ü",
	"&VDash;": "⊫",
	"&Vbar;": "⫫",
	"&Vcy;": "В",
	"&Vdash;": "⊩",
	"&Vdashl;": "⫦",
	"&Vee;": "⋁",
	"&Verbar;": "‖",
	"&Vert;": "‖",
	"&VerticalBar;": "∣",
	"&VerticalLine;": "|",
	"&VerticalSeparator;": "❘",
	"&VerticalTilde;": "≀",
	"&VeryThinSpace;": " ",
	"&Vfr;": "𝔙",
	"&Vopf;": "𝕍",
	"&Vscr;": "𝒱",
	"&Vvdash;": "⊪",
	"&Wcirc;": "Ŵ",
	"&Wedge;": "⋀",
	"&Wfr;": "𝔚",
	"&Wopf;": "𝕎",
	"&Wscr;": "𝒲",
	"&Xfr;": "𝔛",
	"&Xi;": "Ξ",
	"&Xopf;": "𝕏",
	"&Xscr;": "𝒳",
	"&YAcy;": "Я",
	"&YIcy;": "Ї",
	"&YUcy;": "Ю",
	"&Yacute": "Ý",
	"&Yacute;": "Ý",
	"&Ycirc;": "Ŷ",
	"&Ycy;": "Ы",
	"&Yfr;": "𝔜",
	"&Yopf;": "𝕐",
	"&Yscr;": "𝒴",
	"&Yuml;": "Ÿ",
	"&ZHcy;": "Ж",
	"&Zacute;": "Ź",
	"&Zcaron;": "Ž",
	"&Zcy;": "З",
	"&Zdot;": "Ż",
	"&ZeroWidthSpace;": "​",
	"&Zeta;": "Ζ",
	"&Zfr;": "ℨ",
	"&Zopf;": "ℤ",
	"&Zscr;": "𝒵",
	"&aacute": "á",
	"&aacute;": "á",
	"&abreve;": "ă",
	"&ac;": "∾",
	"&acE;": "∾̳",
	"&acd;": "∿",
	"&acirc": "â",
	"&acirc;": "â",
	"&acute": "´",
	"&acute;": "´",
	"&acy;": "а",
	"&aelig": "æ",
	"&aelig;": "æ",
	"&af;": "⁡",
	"&afr;": "𝔞",
	"&agrave": "à",
	"&agrave;": "à",
	"&alefsym;": "ℵ",
	"&aleph;": "ℵ",
	"&alpha;": "α",
	"&amacr;": "ā",
	"&amalg;": "⨿",
	"&amp": "&",
	"&amp;": "&",
	"&and;": "∧",
	"&andand;": "⩕",
	"&andd;": "⩜",
	"&andslope;": "⩘",
	"&andv;": "⩚",
	"&ang;": "∠",
	"&ange;": "⦤",
	"&angle;": "∠",
	"&angmsd;": "∡",
	"&angmsdaa;": "⦨",
	"&angmsdab;": "⦩",
	"&angmsdac;": "⦪",
	"&angmsdad;": "⦫",
	"&angmsdae;": "⦬",
	"&angmsdaf;": "⦭",
	"&angmsdag;": "⦮",
	"&angmsdah;": "⦯",
	"&angrt;": "∟",
	"&angrtvb;": "⊾",
	"&angrtvbd;": "⦝",
	"&angsph;": "∢",
	"&angst;": "Å",
	"&angzarr;": "⍼",
	"&aogon;": "ą",
	"&aopf;": "𝕒",
	"&ap;": "≈",
	"&apE;": "⩰",
	"&apacir;": "⩯",
	"&ape;": "≊",
	"&apid;": "≋",
	"&apos;": "'",
	"&approx;": "≈",
	"&approxeq;": "≊",
	"&aring": "å",
	"&aring;": "å",
	"&ascr;": "𝒶",
	"&ast;": "*",
	"&asymp;": "≈",
	"&asympeq;": "≍",
	"&atilde": "ã",
	"&atilde;": "ã",
	"&auml": "ä",
	"&auml;": "ä",
	"&awconint;": "∳",
	"&awint;": "⨑",
	"&bNot;": "⫭",
	"&backcong;": "≌",
	"&backepsilon;": "϶",
	"&backprime;": "‵",
	"&backsim;": "∽",
	"&backsimeq;": "⋍",
	"&barvee;": "⊽",
	"&barwed;": "⌅",
	"&barwedge;": "⌅",
	"&bbrk;": "⎵",
	"&bbrktbrk;": "⎶",
	"&bcong;": "≌",
	"&bcy;": "б",
	"&bdquo;": "„",
	"&becaus;": "∵",
	"&because;": "∵",
	"&bemptyv;": "⦰",
	"&bepsi;": "϶",
	"&bernou;": "ℬ",
	"&beta;": "β",
	"&beth;": "ℶ",
	"&between;": "≬",
	"&bfr;": "𝔟",
	"&bigcap;": "⋂",
	"&bigcirc;": "◯",
	"&bigcup;": "⋃",
	"&bigodot;": "⨀",
	"&bigoplus;": "⨁",
	"&bigotimes;": "⨂",
	"&bigsqcup;": "⨆",
	"&bigstar;": "★",
	"&bigtriangledown;": "▽",
	"&bigtriangleup;": "△",
	"&biguplus;": "⨄",
	"&bigvee;": "⋁",
	"&bigwedge;": "⋀",
	"&bkarow;": "⤍",
	"&blacklozenge;": "⧫",
	"&blacksquare;": "▪",
	"&blacktriangle;": "▴",
	"&blacktriangledown;": "▾",
	"&blacktriangleleft;": "◂",
	"&blacktriangleright;": "▸",
	"&blank;": "␣",
	"&blk12;": "▒",
	"&blk14;": "░",
	"&blk34;": "▓",
	"&block;": "█",
	"&bne;": "=⃥",
	"&bnequiv;": "≡⃥",
	"&bnot;": "⌐",
	"&bopf;": "𝕓",
	"&bot;": "⊥",
	"&bottom;": "⊥",
	"&bowtie;": "⋈",
	"&boxDL;": "╗",
	"&boxDR;": "╔",
	"&boxDl;": "╖",
	"&boxDr;": "╓",
	"&boxH;": "═",
	"&boxHD;": "╦",
	"&boxHU;": "╩",
	"&boxHd;": "╤",
	"&boxHu;": "╧",
	"&boxUL;": "╝",
	"&boxUR;": "╚",
	"&boxUl;": "╜",
	"&boxUr;": "╙",
	"&boxV;": "║",
	"&boxVH;": "╬",
	"&boxVL;": "╣",
	"&boxVR;": "╠",
	"&boxVh;": "╫",
	"&boxVl;": "╢",
	"&boxVr;": "╟",
	"&boxbox;": "⧉",
	"&boxdL;": "╕",
	"&boxdR;": "╒",
	"&boxdl;": "┐",
	"&boxdr;": "┌",
	"&boxh;": "─",
	"&boxhD;": "╥",
	"&boxhU;": "╨",
	"&boxhd;": "┬",
	"&boxhu;": "┴",
	"&boxminus;": "⊟",
	"&boxplus;": "⊞",
	"&boxtimes;": "⊠",
	"&boxuL;": "╛",
	"&boxuR;": "╘",
	"&boxul;": "┘",
	"&boxur;": "└",
	"&boxv;": "│",
	"&boxvH;": "╪",
	"&boxvL;": "╡",
	"&boxvR;": "╞",
	"&boxvh;": "┼",
	"&boxvl;": "┤",
	"&boxvr;": "├",
	"&bprime;": "‵",
	"&breve;": "˘",
	"&brvbar": "¦",
	"&brvbar;": "¦",
	"&bscr;": "𝒷",
	"&bsemi;": "⁏",
	"&bsim;": "∽",
	"&bsime;": "⋍",
	"&bsol;": "\\",
	"&bsolb;": "⧅",
	"&bsolhsub;": "⟈",
	"&bull;": "•",
	"&bullet;": "•",
	"&bump;": "≎",
	"&bumpE;": "⪮",
	"&bumpe;": "≏",
	"&bumpeq;": "≏",
	"&cacute;": "ć",
	"&cap;": "∩",
	"&capand;": "⩄",
	"&capbrcup;": "⩉",
	"&capcap;": "⩋",
	"&capcup;": "⩇",
	"&capdot;": "⩀",
	"&caps;": "∩︀",
	"&caret;": "⁁",
	"&caron;": "ˇ",
	"&ccaps;": "⩍",
	"&ccaron;": "č",
	"&ccedil": "ç",
	"&ccedil;": "ç",
	"&ccirc;": "ĉ",
	"&ccups;": "⩌",
	"&ccupssm;": "⩐",
	"&cdot;": "ċ",
	"&cedil": "¸",
	"&cedil;": "¸",
	"&cemptyv;": "⦲",
	"&cent": "¢",
	"&cent;": "¢",
	"&centerdot;": "·",
	"&cfr;": "𝔠",
	"&chcy;": "ч",
	"&check;": "✓",
	"&checkmark;": "✓",
	"&chi;": "χ",
	"&cir;": "○",
	"&cirE;": "⧃",
	"&circ;": "ˆ",
	"&circeq;": "≗",
	"&circlearrowleft;": "↺",
	"&circlearrowright;": "↻",
	"&circledR;": "®",
	"&circledS;": "Ⓢ",
	"&circledast;": "⊛",
	"&circledcirc;": "⊚",
	"&circleddash;": "⊝",
	"&cire;": "≗",
	"&cirfnint;": "⨐",
	"&cirmid;": "⫯",
	"&cirscir;": "⧂",
	"&clubs;": "♣",
	"&clubsuit;": "♣",
	"&colon;": ":",
	"&colone;": "≔",
	"&coloneq;": "≔",
	"&comma;": ",",
	"&commat;": "@",
	"&comp;": "∁",
	"&compfn;": "∘",
	"&complement;": "∁",
	"&complexes;": "ℂ",
	"&cong;": "≅",
	"&congdot;": "⩭",
	"&conint;": "∮",
	"&copf;": "𝕔",
	"&coprod;": "∐",
	"&copy": "©",
	"&copy;": "©",
	"&copysr;": "℗",
	"&crarr;": "↵",
	"&cross;": "✗",
	"&cscr;": "𝒸",
	"&csub;": "⫏",
	"&csube;": "⫑",
	"&csup;": "⫐",
	"&csupe;": "⫒",
	"&ctdot;": "⋯",
	"&cudarrl;": "⤸",
	"&cudarrr;": "⤵",
	"&cuepr;": "⋞",
	"&cuesc;": "⋟",
	"&cularr;": "↶",
	"&cularrp;": "⤽",
	"&cup;": "∪",
	"&cupbrcap;": "⩈",
	"&cupcap;": "⩆",
	"&cupcup;": "⩊",
	"&cupdot;": "⊍",
	"&cupor;": "⩅",
	"&cups;": "∪︀",
	"&curarr;": "↷",
	"&curarrm;": "⤼",
	"&curlyeqprec;": "⋞",
	"&curlyeqsucc;": "⋟",
	"&curlyvee;": "⋎",
	"&curlywedge;": "⋏",
	"&curren": "¤",
	"&curren;": "¤",
	"&curvearrowleft;": "↶",
	"&curvearrowright;": "↷",
	"&cuvee;": "⋎",
	"&cuwed;": "⋏",
	"&cwconint;": "∲",
	"&cwint;": "∱",
	"&cylcty;": "⌭",
	"&dArr;": "⇓",
	"&dHar;": "⥥",
	"&dagger;": "†",
	"&daleth;": "ℸ",
	"&darr;": "↓",
	"&dash;": "‐",
	"&dashv;": "⊣",
	"&dbkarow;": "⤏",
	"&dblac;": "˝",
	"&dcaron;": "ď",
	"&dcy;": "д",
	"&dd;": "ⅆ",
	"&ddagger;": "‡",
	"&ddarr;": "⇊",
	"&ddotseq;": "⩷",
	"&deg": "°",
	"&deg;": "°",
	"&delta;": "δ",
	"&demptyv;": "⦱",
	"&dfisht;": "⥿",
	"&dfr;": "𝔡",
	"&dharl;": "⇃",
	"&dharr;": "⇂",
	"&diam;": "⋄",
	"&diamond;": "⋄",
	"&diamondsuit;": "♦",
	"&diams;": "♦",
	"&die;": "¨",
	"&digamma;": "ϝ",
	"&disin;": "⋲",
	"&div;": "÷",
	"&divide": "÷",
	"&divide;": "÷",
	"&divideontimes;": "⋇",
	"&divonx;": "⋇",
	"&djcy;": "ђ",
	"&dlcorn;": "⌞",
	"&dlcrop;": "⌍",
	"&dollar;": "$",
	"&dopf;": "𝕕",
	"&dot;": "˙",
	"&doteq;": "≐",
	"&doteqdot;": "≑",
	"&dotminus;": "∸",
	"&dotplus;": "∔",
	"&dotsquare;": "⊡",
	"&doublebarwedge;": "⌆",
	"&downarrow;": "↓",
	"&downdownarrows;": "⇊",
	"&downharpoonleft;": "⇃",
	"&downharpoonright;": "⇂",
	"&drbkarow;": "⤐",
	"&drcorn;": "⌟",
	"&drcrop;": "⌌",
	"&dscr;": "𝒹",
	"&dscy;": "ѕ",
	"&dsol;": "⧶",
	"&dstrok;": "đ",
	"&dtdot;": "⋱",
	"&dtri;": "▿",
	"&dtrif;": "▾",
	"&duarr;": "⇵",
	"&duhar;": "⥯",
	"&dwangle;": "⦦",
	"&dzcy;": "џ",
	"&dzigrarr;": "⟿",
	"&eDDot;": "⩷",
	"&eDot;": "≑",
	"&eacute": "é",
	"&eacute;": "é",
	"&easter;": "⩮",
	"&ecaron;": "ě",
	"&ecir;": "≖",
	"&ecirc": "ê",
	"&ecirc;": "ê",
	"&ecolon;": "≕",
	"&ecy;": "э",
	"&edot;": "ė",
	"&ee;": "ⅇ",
	"&efDot;": "≒",
	"&efr;": "𝔢",
	"&eg;": "⪚",
	"&egrave": "è",
	"&egrave;": "è",
	"&egs;": "⪖",
	"&egsdot;": "⪘",
	"&el;": "⪙",
	"&elinters;": "⏧",
	"&ell;": "ℓ",
	"&els;": "⪕",
	"&elsdot;": "⪗",
	"&emacr;": "ē",
	"&empty;": "∅",
	"&emptyset;": "∅",
	"&emptyv;": "∅",
	"&emsp13;": " ",
	"&emsp14;": " ",
	"&emsp;": " ",
	"&eng;": "ŋ",
	"&ensp;": " ",
	"&eogon;": "ę",
	"&eopf;": "𝕖",
	"&epar;": "⋕",
	"&eparsl;": "⧣",
	"&eplus;": "⩱",
	"&epsi;": "ε",
	"&epsilon;": "ε",
	"&epsiv;": "ϵ",
	"&eqcirc;": "≖",
	"&eqcolon;": "≕",
	"&eqsim;": "≂",
	"&eqslantgtr;": "⪖",
	"&eqslantless;": "⪕",
	"&equals;": "=",
	"&equest;": "≟",
	"&equiv;": "≡",
	"&equivDD;": "⩸",
	"&eqvparsl;": "⧥",
	"&erDot;": "≓",
	"&erarr;": "⥱",
	"&escr;": "ℯ",
	"&esdot;": "≐",
	"&esim;": "≂",
	"&eta;": "η",
	"&eth": "ð",
	"&eth;": "ð",
	"&euml": "ë",
	"&euml;": "ë",
	"&euro;": "€",
	"&excl;": "!",
	"&exist;": "∃",
	"&expectation;": "ℰ",
	"&exponentiale;": "ⅇ",
	"&fallingdotseq;": "≒",
	"&fcy;": "ф",
	"&female;": "♀",
	"&ffilig;": "ﬃ",
	"&fflig;": "ﬀ",
	"&ffllig;": "ﬄ",
	"&ffr;": "𝔣",
	"&filig;": "ﬁ",
	"&fjlig;": "fj",
	"&flat;": "♭",
	"&fllig;": "ﬂ",
	"&fltns;": "▱",
	"&fnof;": "ƒ",
	"&fopf;": "𝕗",
	"&forall;": "∀",
	"&fork;": "⋔",
	"&forkv;": "⫙",
	"&fpartint;": "⨍",
	"&frac12": "½",
	"&frac12;": "½",
	"&frac13;": "⅓",
	"&frac14": "¼",
	"&frac14;": "¼",
	"&frac15;": "⅕",
	"&frac16;": "⅙",
	"&frac18;": "⅛",
	"&frac23;": "⅔",
	"&frac25;": "⅖",
	"&frac34": "¾",
	"&frac34;": "¾",
	"&frac35;": "⅗",
	"&frac38;": "⅜",
	"&frac45;": "⅘",
	"&frac56;": "⅚",
	"&frac58;": "⅝",
	"&frac78;": "⅞",
	"&frasl;": "⁄",
	"&frown;": "⌢",
	"&fscr;": "𝒻",
	"&gE;": "≧",
	"&gEl;": "⪌",
	"&gacute;": "ǵ",
	"&gamma;": "γ",
	"&gammad;": "ϝ",
	"&gap;": "⪆",
	"&gbreve;": "ğ",
	"&gcirc;": "ĝ",
	"&gcy;": "г",
	"&gdot;": "ġ",
	"&ge;": "≥",
	"&gel;": "⋛",
	"&geq;": "≥",
	"&geqq;": "≧",
	"&geqslant;": "⩾",
	"&ges;": "⩾",
	"&gescc;": "⪩",
	"&gesdot;": "⪀",
	"&gesdoto;": "⪂",
	"&gesdotol;": "⪄",
	"&gesl;": "⋛︀",
	"&gesles;": "⪔",
	"&gfr;": "𝔤",
	"&gg;": "≫",
	"&ggg;": "⋙",
	"&gimel;": "ℷ",
	"&gjcy;": "ѓ",
	"&gl;": "≷",
	"&glE;": "⪒",
	"&gla;": "⪥",
	"&glj;": "⪤",
	"&gnE;": "≩",
	"&gnap;": "⪊",
	"&gnapprox;": "⪊",
	"&gne;": "⪈",
	"&gneq;": "⪈",
	"&gneqq;": "≩",
	"&gnsim;": "⋧",
	"&gopf;": "𝕘",
	"&grave;": "`",
	"&gscr;": "ℊ",
	"&gsim;": "≳",
	"&gsime;": "⪎",
	"&gsiml;": "⪐",
	"&gt": ">",
	"&gt;": ">",
	"&gtcc;": "⪧",
	"&gtcir;": "⩺",
	"&gtdot;": "⋗",
	"&gtlPar;": "⦕",
	"&gtquest;": "⩼",
	"&gtrapprox;": "⪆",
	"&gtrarr;": "⥸",
	"&gtrdot;": "⋗",
	"&gtreqless;": "⋛",
	"&gtreqqless;": "⪌",
	"&gtrless;": "≷",
	"&gtrsim;": "≳",
	"&gvertneqq;": "≩︀",
	"&gvnE;": "≩︀",
	"&hArr;": "⇔",
	"&hairsp;": " ",
	"&half;": "½",
	"&hamilt;": "ℋ",
	"&hardcy;": "ъ",
	"&harr;": "↔",
	"&harrcir;": "⥈",
	"&harrw;": "↭",
	"&hbar;": "ℏ",
	"&hcirc;": "ĥ",
	"&hearts;": "♥",
	"&heartsuit;": "♥",
	"&hellip;": "…",
	"&hercon;": "⊹",
	"&hfr;": "𝔥",
	"&hksearow;": "⤥",
	"&hkswarow;": "⤦",
	"&hoarr;": "⇿",
	"&homtht;": "∻",
	"&hookleftarrow;": "↩",
	"&hookrightarrow;": "↪",
	"&hopf;": "𝕙",
	"&horbar;": "―",
	"&hscr;": "𝒽",
	"&hslash;": "ℏ",
	"&hstrok;": "ħ",
	"&hybull;": "⁃",
	"&hyphen;": "‐",
	"&iacute": "í",
	"&iacute;": "í",
	"&ic;": "⁣",
	"&icirc": "î",
	"&icirc;": "î",
	"&icy;": "и",
	"&iecy;": "е",
	"&iexcl": "¡",
	"&iexcl;": "¡",
	"&iff;": "⇔",
	"&ifr;": "𝔦",
	"&igrave": "ì",
	"&igrave;": "ì",
	"&ii;": "ⅈ",
	"&iiiint;": "⨌",
	"&iiint;": "∭",
	"&iinfin;": "⧜",
	"&iiota;": "℩",
	"&ijlig;": "ĳ",
	"&imacr;": "ī",
	"&image;": "ℑ",
	"&imagline;": "ℐ",
	"&imagpart;": "ℑ",
	"&imath;": "ı",
	"&imof;": "⊷",
	"&imped;": "Ƶ",
	"&in;": "∈",
	"&incare;": "℅",
	"&infin;": "∞",
	"&infintie;": "⧝",
	"&inodot;": "ı",
	"&int;": "∫",
	"&intcal;": "⊺",
	"&integers;": "ℤ",
	"&intercal;": "⊺",
	"&intlarhk;": "⨗",
	"&intprod;": "⨼",
	"&iocy;": "ё",
	"&iogon;": "į",
	"&iopf;": "𝕚",
	"&iota;": "ι",
	"&iprod;": "⨼",
	"&iquest": "¿",
	"&iquest;": "¿",
	"&iscr;": "𝒾",
	"&isin;": "∈",
	"&isinE;": "⋹",
	"&isindot;": "⋵",
	"&isins;": "⋴",
	"&isinsv;": "⋳",
	"&isinv;": "∈",
	"&it;": "⁢",
	"&itilde;": "ĩ",
	"&iukcy;": "і",
	"&iuml": "ï",
	"&iuml;": "ï",
	"&jcirc;": "ĵ",
	"&jcy;": "й",
	"&jfr;": "𝔧",
	"&jmath;": "ȷ",
	"&jopf;": "𝕛",
	"&jscr;": "𝒿",
	"&jsercy;": "ј",
	"&jukcy;": "є",
	"&kappa;": "κ",
	"&kappav;": "ϰ",
	"&kcedil;": "ķ",
	"&kcy;": "к",
	"&kfr;": "𝔨",
	"&kgreen;": "ĸ",
	"&khcy;": "х",
	"&kjcy;": "ќ",
	"&kopf;": "𝕜",
	"&kscr;": "𝓀",
	"&lAarr;": "⇚",
	"&lArr;": "⇐",
	"&lAtail;": "⤛",
	"&lBarr;": "⤎",
	"&lE;": "≦",
	"&lEg;": "⪋",
	"&lHar;": "⥢",
	"&lacute;": "ĺ",
	"&laemptyv;": "⦴",
	"&lagran;": "ℒ",
	"&lambda;": "λ",
	"&lang;": "⟨",
	"&langd;": "⦑",
	"&langle;": "⟨",
	"&lap;": "⪅",
	"&laquo": "«",
	"&laquo;": "«",
	"&larr;": "←",
	"&larrb;": "⇤",
	"&larrbfs;": "⤟",
	"&larrfs;": "⤝",
	"&larrhk;": "↩",
	"&larrlp;": "↫",
	"&larrpl;": "⤹",
	"&larrsim;": "⥳",
	"&larrtl;": "↢",
	"&lat;": "⪫",
	"&latail;": "⤙",
	"&late;": "⪭",
	"&lates;": "⪭︀",
	"&lbarr;": "⤌",
	"&lbbrk;": "❲",
	"&lbrace;": "{",
	"&lbrack;": "[",
	"&lbrke;": "⦋",
	"&lbrksld;": "⦏",
	"&lbrkslu;": "⦍",
	"&lcaron;": "ľ",
	"&lcedil;": "ļ",
	"&lceil;": "⌈",
	"&lcub;": "{",
	"&lcy;": "л",
	"&ldca;": "⤶",
	"&ldquo;": "“",
	"&ldquor;": "„",
	"&ldrdhar;": "⥧",
	"&ldrushar;": "⥋",
	"&ldsh;": "↲",
	"&le;": "≤",
	"&leftarrow;": "←",
	"&leftarrowtail;": "↢",
	"&leftharpoondown;": "↽",
	"&leftharpoonup;": "↼",
	"&leftleftarrows;": "⇇",
	"&leftrightarrow;": "↔",
	"&leftrightarrows;": "⇆",
	"&leftrightharpoons;": "⇋",
	"&leftrightsquigarrow;": "↭",
	"&leftthreetimes;": "⋋",
	"&leg;": "⋚",
	"&leq;": "≤",
	"&leqq;": "≦",
	"&leqslant;": "⩽",
	"&les;": "⩽",
	"&lescc;": "⪨",
	"&lesdot;": "⩿",
	"&lesdoto;": "⪁",
	"&lesdotor;": "⪃",
	"&lesg;": "⋚︀",
	"&lesges;": "⪓",
	"&lessapprox;": "⪅",
	"&lessdot;": "⋖",
	"&lesseqgtr;": "⋚",
	"&lesseqqgtr;": "⪋",
	"&lessgtr;": "≶",
	"&lesssim;": "≲",
	"&lfisht;": "⥼",
	"&lfloor;": "⌊",
	"&lfr;": "𝔩",
	"&lg;": "≶",
	"&lgE;": "⪑",
	"&lhard;": "↽",
	"&lharu;": "↼",
	"&lharul;": "⥪",
	"&lhblk;": "▄",
	"&ljcy;": "љ",
	"&ll;": "≪",
	"&llarr;": "⇇",
	"&llcorner;": "⌞",
	"&llhard;": "⥫",
	"&lltri;": "◺",
	"&lmidot;": "ŀ",
	"&lmoust;": "⎰",
	"&lmoustache;": "⎰",
	"&lnE;": "≨",
	"&lnap;": "⪉",
	"&lnapprox;": "⪉",
	"&lne;": "⪇",
	"&lneq;": "⪇",
	"&lneqq;": "≨",
	"&lnsim;": "⋦",
	"&loang;": "⟬",
	"&loarr;": "⇽",
	"&lobrk;": "⟦",
	"&longleftarrow;": "⟵",
	"&longleftrightarrow;": "⟷",
	"&longmapsto;": "⟼",
	"&longrightarrow;": "⟶",
	"&looparrowleft;": "↫",
	"&looparrowright;": "↬",
	"&lopar;": "⦅",
	"&lopf;": "𝕝",
	"&loplus;": "⨭",
	"&lotimes;": "⨴",
	"&lowast;": "∗",
	"&lowbar;": "_",
	"&loz;": "◊",
	"&lozenge;": "◊",
	"&lozf;": "⧫",
	"&lpar;": "(",
	"&lparlt;": "⦓",
	"&lrarr;": "⇆",
	"&lrcorner;": "⌟",
	"&lrhar;": "⇋",
	"&lrhard;": "⥭",
	"&lrm;": "‎",
	"&lrtri;": "⊿",
	"&lsaquo;": "‹",
	"&lscr;": "𝓁",
	"&lsh;": "↰",
	"&lsim;": "≲",
	"&lsime;": "⪍",
	"&lsimg;": "⪏",
	"&lsqb;": "[",
	"&lsquo;": "‘",
	"&lsquor;": "‚",
	"&lstrok;": "ł",
	"&lt": "<",
	"&lt;": "<",
	"&ltcc;": "⪦",
	"&ltcir;": "⩹",
	"&ltdot;": "⋖",
	"&lthree;": "⋋",
	"&ltimes;": "⋉",
	"&ltlarr;": "⥶",
	"&ltquest;": "⩻",
	"&ltrPar;": "⦖",
	"&ltri;": "◃",
	"&ltrie;": "⊴",
	"&ltrif;": "◂",
	"&lurdshar;": "⥊",
	"&luruhar;": "⥦",
	"&lvertneqq;": "≨︀",
	"&lvnE;": "≨︀",
	"&mDDot;": "∺",
	"&macr": "¯",
	"&macr;": "¯",
	"&male;": "♂",
	"&malt;": "✠",
	"&maltese;": "✠",
	"&map;": "↦",
	"&mapsto;": "↦",
	"&mapstodown;": "↧",
	"&mapstoleft;": "↤",
	"&mapstoup;": "↥",
	"&marker;": "▮",
	"&mcomma;": "⨩",
	"&mcy;": "м",
	"&mdash;": "—",
	"&measuredangle;": "∡",
	"&mfr;": "𝔪",
	"&mho;": "℧",
	"&micro": "µ",
	"&micro;": "µ",
	"&mid;": "∣",
	"&midast;": "*",
	"&midcir;": "⫰",
	"&middot": "·",
	"&middot;": "·",
	"&minus;": "−",
	"&minusb;": "⊟",
	"&minusd;": "∸",
	"&minusdu;": "⨪",
	"&mlcp;": "⫛",
	"&mldr;": "…",
	"&mnplus;": "∓",
	"&models;": "⊧",
	"&mopf;": "𝕞",
	"&mp;": "∓",
	"&mscr;": "𝓂",
	"&mstpos;": "∾",
	"&mu;": "μ",
	"&multimap;": "⊸",
	"&mumap;": "⊸",
	"&nGg;": "⋙̸",
	"&nGt;": "≫⃒",
	"&nGtv;": "≫̸",
	"&nLeftarrow;": "⇍",
	"&nLeftrightarrow;": "⇎",
	"&nLl;": "⋘̸",
	"&nLt;": "≪⃒",
	"&nLtv;": "≪̸",
	"&nRightarrow;": "⇏",
	"&nVDash;": "⊯",
	"&nVdash;": "⊮",
	"&nabla;": "∇",
	"&nacute;": "ń",
	"&nang;": "∠⃒",
	"&nap;": "≉",
	"&napE;": "⩰̸",
	"&napid;": "≋̸",
	"&napos;": "ŉ",
	"&napprox;": "≉",
	"&natur;": "♮",
	"&natural;": "♮",
	"&naturals;": "ℕ",
	"&nbsp": "\xA0",
	"&nbsp;": "\xA0",
	"&nbump;": "≎̸",
	"&nbumpe;": "≏̸",
	"&ncap;": "⩃",
	"&ncaron;": "ň",
	"&ncedil;": "ņ",
	"&ncong;": "≇",
	"&ncongdot;": "⩭̸",
	"&ncup;": "⩂",
	"&ncy;": "н",
	"&ndash;": "–",
	"&ne;": "≠",
	"&neArr;": "⇗",
	"&nearhk;": "⤤",
	"&nearr;": "↗",
	"&nearrow;": "↗",
	"&nedot;": "≐̸",
	"&nequiv;": "≢",
	"&nesear;": "⤨",
	"&nesim;": "≂̸",
	"&nexist;": "∄",
	"&nexists;": "∄",
	"&nfr;": "𝔫",
	"&ngE;": "≧̸",
	"&nge;": "≱",
	"&ngeq;": "≱",
	"&ngeqq;": "≧̸",
	"&ngeqslant;": "⩾̸",
	"&nges;": "⩾̸",
	"&ngsim;": "≵",
	"&ngt;": "≯",
	"&ngtr;": "≯",
	"&nhArr;": "⇎",
	"&nharr;": "↮",
	"&nhpar;": "⫲",
	"&ni;": "∋",
	"&nis;": "⋼",
	"&nisd;": "⋺",
	"&niv;": "∋",
	"&njcy;": "њ",
	"&nlArr;": "⇍",
	"&nlE;": "≦̸",
	"&nlarr;": "↚",
	"&nldr;": "‥",
	"&nle;": "≰",
	"&nleftarrow;": "↚",
	"&nleftrightarrow;": "↮",
	"&nleq;": "≰",
	"&nleqq;": "≦̸",
	"&nleqslant;": "⩽̸",
	"&nles;": "⩽̸",
	"&nless;": "≮",
	"&nlsim;": "≴",
	"&nlt;": "≮",
	"&nltri;": "⋪",
	"&nltrie;": "⋬",
	"&nmid;": "∤",
	"&nopf;": "𝕟",
	"&not": "¬",
	"&not;": "¬",
	"&notin;": "∉",
	"&notinE;": "⋹̸",
	"&notindot;": "⋵̸",
	"&notinva;": "∉",
	"&notinvb;": "⋷",
	"&notinvc;": "⋶",
	"&notni;": "∌",
	"&notniva;": "∌",
	"&notnivb;": "⋾",
	"&notnivc;": "⋽",
	"&npar;": "∦",
	"&nparallel;": "∦",
	"&nparsl;": "⫽⃥",
	"&npart;": "∂̸",
	"&npolint;": "⨔",
	"&npr;": "⊀",
	"&nprcue;": "⋠",
	"&npre;": "⪯̸",
	"&nprec;": "⊀",
	"&npreceq;": "⪯̸",
	"&nrArr;": "⇏",
	"&nrarr;": "↛",
	"&nrarrc;": "⤳̸",
	"&nrarrw;": "↝̸",
	"&nrightarrow;": "↛",
	"&nrtri;": "⋫",
	"&nrtrie;": "⋭",
	"&nsc;": "⊁",
	"&nsccue;": "⋡",
	"&nsce;": "⪰̸",
	"&nscr;": "𝓃",
	"&nshortmid;": "∤",
	"&nshortparallel;": "∦",
	"&nsim;": "≁",
	"&nsime;": "≄",
	"&nsimeq;": "≄",
	"&nsmid;": "∤",
	"&nspar;": "∦",
	"&nsqsube;": "⋢",
	"&nsqsupe;": "⋣",
	"&nsub;": "⊄",
	"&nsubE;": "⫅̸",
	"&nsube;": "⊈",
	"&nsubset;": "⊂⃒",
	"&nsubseteq;": "⊈",
	"&nsubseteqq;": "⫅̸",
	"&nsucc;": "⊁",
	"&nsucceq;": "⪰̸",
	"&nsup;": "⊅",
	"&nsupE;": "⫆̸",
	"&nsupe;": "⊉",
	"&nsupset;": "⊃⃒",
	"&nsupseteq;": "⊉",
	"&nsupseteqq;": "⫆̸",
	"&ntgl;": "≹",
	"&ntilde": "ñ",
	"&ntilde;": "ñ",
	"&ntlg;": "≸",
	"&ntriangleleft;": "⋪",
	"&ntrianglelefteq;": "⋬",
	"&ntriangleright;": "⋫",
	"&ntrianglerighteq;": "⋭",
	"&nu;": "ν",
	"&num;": "#",
	"&numero;": "№",
	"&numsp;": " ",
	"&nvDash;": "⊭",
	"&nvHarr;": "⤄",
	"&nvap;": "≍⃒",
	"&nvdash;": "⊬",
	"&nvge;": "≥⃒",
	"&nvgt;": ">⃒",
	"&nvinfin;": "⧞",
	"&nvlArr;": "⤂",
	"&nvle;": "≤⃒",
	"&nvlt;": "<⃒",
	"&nvltrie;": "⊴⃒",
	"&nvrArr;": "⤃",
	"&nvrtrie;": "⊵⃒",
	"&nvsim;": "∼⃒",
	"&nwArr;": "⇖",
	"&nwarhk;": "⤣",
	"&nwarr;": "↖",
	"&nwarrow;": "↖",
	"&nwnear;": "⤧",
	"&oS;": "Ⓢ",
	"&oacute": "ó",
	"&oacute;": "ó",
	"&oast;": "⊛",
	"&ocir;": "⊚",
	"&ocirc": "ô",
	"&ocirc;": "ô",
	"&ocy;": "о",
	"&odash;": "⊝",
	"&odblac;": "ő",
	"&odiv;": "⨸",
	"&odot;": "⊙",
	"&odsold;": "⦼",
	"&oelig;": "œ",
	"&ofcir;": "⦿",
	"&ofr;": "𝔬",
	"&ogon;": "˛",
	"&ograve": "ò",
	"&ograve;": "ò",
	"&ogt;": "⧁",
	"&ohbar;": "⦵",
	"&ohm;": "Ω",
	"&oint;": "∮",
	"&olarr;": "↺",
	"&olcir;": "⦾",
	"&olcross;": "⦻",
	"&oline;": "‾",
	"&olt;": "⧀",
	"&omacr;": "ō",
	"&omega;": "ω",
	"&omicron;": "ο",
	"&omid;": "⦶",
	"&ominus;": "⊖",
	"&oopf;": "𝕠",
	"&opar;": "⦷",
	"&operp;": "⦹",
	"&oplus;": "⊕",
	"&or;": "∨",
	"&orarr;": "↻",
	"&ord;": "⩝",
	"&order;": "ℴ",
	"&orderof;": "ℴ",
	"&ordf": "ª",
	"&ordf;": "ª",
	"&ordm": "º",
	"&ordm;": "º",
	"&origof;": "⊶",
	"&oror;": "⩖",
	"&orslope;": "⩗",
	"&orv;": "⩛",
	"&oscr;": "ℴ",
	"&oslash": "ø",
	"&oslash;": "ø",
	"&osol;": "⊘",
	"&otilde": "õ",
	"&otilde;": "õ",
	"&otimes;": "⊗",
	"&otimesas;": "⨶",
	"&ouml": "ö",
	"&ouml;": "ö",
	"&ovbar;": "⌽",
	"&par;": "∥",
	"&para": "¶",
	"&para;": "¶",
	"&parallel;": "∥",
	"&parsim;": "⫳",
	"&parsl;": "⫽",
	"&part;": "∂",
	"&pcy;": "п",
	"&percnt;": "%",
	"&period;": ".",
	"&permil;": "‰",
	"&perp;": "⊥",
	"&pertenk;": "‱",
	"&pfr;": "𝔭",
	"&phi;": "φ",
	"&phiv;": "ϕ",
	"&phmmat;": "ℳ",
	"&phone;": "☎",
	"&pi;": "π",
	"&pitchfork;": "⋔",
	"&piv;": "ϖ",
	"&planck;": "ℏ",
	"&planckh;": "ℎ",
	"&plankv;": "ℏ",
	"&plus;": "+",
	"&plusacir;": "⨣",
	"&plusb;": "⊞",
	"&pluscir;": "⨢",
	"&plusdo;": "∔",
	"&plusdu;": "⨥",
	"&pluse;": "⩲",
	"&plusmn": "±",
	"&plusmn;": "±",
	"&plussim;": "⨦",
	"&plustwo;": "⨧",
	"&pm;": "±",
	"&pointint;": "⨕",
	"&popf;": "𝕡",
	"&pound": "£",
	"&pound;": "£",
	"&pr;": "≺",
	"&prE;": "⪳",
	"&prap;": "⪷",
	"&prcue;": "≼",
	"&pre;": "⪯",
	"&prec;": "≺",
	"&precapprox;": "⪷",
	"&preccurlyeq;": "≼",
	"&preceq;": "⪯",
	"&precnapprox;": "⪹",
	"&precneqq;": "⪵",
	"&precnsim;": "⋨",
	"&precsim;": "≾",
	"&prime;": "′",
	"&primes;": "ℙ",
	"&prnE;": "⪵",
	"&prnap;": "⪹",
	"&prnsim;": "⋨",
	"&prod;": "∏",
	"&profalar;": "⌮",
	"&profline;": "⌒",
	"&profsurf;": "⌓",
	"&prop;": "∝",
	"&propto;": "∝",
	"&prsim;": "≾",
	"&prurel;": "⊰",
	"&pscr;": "𝓅",
	"&psi;": "ψ",
	"&puncsp;": " ",
	"&qfr;": "𝔮",
	"&qint;": "⨌",
	"&qopf;": "𝕢",
	"&qprime;": "⁗",
	"&qscr;": "𝓆",
	"&quaternions;": "ℍ",
	"&quatint;": "⨖",
	"&quest;": "?",
	"&questeq;": "≟",
	"&quot": "\"",
	"&quot;": "\"",
	"&rAarr;": "⇛",
	"&rArr;": "⇒",
	"&rAtail;": "⤜",
	"&rBarr;": "⤏",
	"&rHar;": "⥤",
	"&race;": "∽̱",
	"&racute;": "ŕ",
	"&radic;": "√",
	"&raemptyv;": "⦳",
	"&rang;": "⟩",
	"&rangd;": "⦒",
	"&range;": "⦥",
	"&rangle;": "⟩",
	"&raquo": "»",
	"&raquo;": "»",
	"&rarr;": "→",
	"&rarrap;": "⥵",
	"&rarrb;": "⇥",
	"&rarrbfs;": "⤠",
	"&rarrc;": "⤳",
	"&rarrfs;": "⤞",
	"&rarrhk;": "↪",
	"&rarrlp;": "↬",
	"&rarrpl;": "⥅",
	"&rarrsim;": "⥴",
	"&rarrtl;": "↣",
	"&rarrw;": "↝",
	"&ratail;": "⤚",
	"&ratio;": "∶",
	"&rationals;": "ℚ",
	"&rbarr;": "⤍",
	"&rbbrk;": "❳",
	"&rbrace;": "}",
	"&rbrack;": "]",
	"&rbrke;": "⦌",
	"&rbrksld;": "⦎",
	"&rbrkslu;": "⦐",
	"&rcaron;": "ř",
	"&rcedil;": "ŗ",
	"&rceil;": "⌉",
	"&rcub;": "}",
	"&rcy;": "р",
	"&rdca;": "⤷",
	"&rdldhar;": "⥩",
	"&rdquo;": "”",
	"&rdquor;": "”",
	"&rdsh;": "↳",
	"&real;": "ℜ",
	"&realine;": "ℛ",
	"&realpart;": "ℜ",
	"&reals;": "ℝ",
	"&rect;": "▭",
	"&reg": "®",
	"&reg;": "®",
	"&rfisht;": "⥽",
	"&rfloor;": "⌋",
	"&rfr;": "𝔯",
	"&rhard;": "⇁",
	"&rharu;": "⇀",
	"&rharul;": "⥬",
	"&rho;": "ρ",
	"&rhov;": "ϱ",
	"&rightarrow;": "→",
	"&rightarrowtail;": "↣",
	"&rightharpoondown;": "⇁",
	"&rightharpoonup;": "⇀",
	"&rightleftarrows;": "⇄",
	"&rightleftharpoons;": "⇌",
	"&rightrightarrows;": "⇉",
	"&rightsquigarrow;": "↝",
	"&rightthreetimes;": "⋌",
	"&ring;": "˚",
	"&risingdotseq;": "≓",
	"&rlarr;": "⇄",
	"&rlhar;": "⇌",
	"&rlm;": "‏",
	"&rmoust;": "⎱",
	"&rmoustache;": "⎱",
	"&rnmid;": "⫮",
	"&roang;": "⟭",
	"&roarr;": "⇾",
	"&robrk;": "⟧",
	"&ropar;": "⦆",
	"&ropf;": "𝕣",
	"&roplus;": "⨮",
	"&rotimes;": "⨵",
	"&rpar;": ")",
	"&rpargt;": "⦔",
	"&rppolint;": "⨒",
	"&rrarr;": "⇉",
	"&rsaquo;": "›",
	"&rscr;": "𝓇",
	"&rsh;": "↱",
	"&rsqb;": "]",
	"&rsquo;": "’",
	"&rsquor;": "’",
	"&rthree;": "⋌",
	"&rtimes;": "⋊",
	"&rtri;": "▹",
	"&rtrie;": "⊵",
	"&rtrif;": "▸",
	"&rtriltri;": "⧎",
	"&ruluhar;": "⥨",
	"&rx;": "℞",
	"&sacute;": "ś",
	"&sbquo;": "‚",
	"&sc;": "≻",
	"&scE;": "⪴",
	"&scap;": "⪸",
	"&scaron;": "š",
	"&sccue;": "≽",
	"&sce;": "⪰",
	"&scedil;": "ş",
	"&scirc;": "ŝ",
	"&scnE;": "⪶",
	"&scnap;": "⪺",
	"&scnsim;": "⋩",
	"&scpolint;": "⨓",
	"&scsim;": "≿",
	"&scy;": "с",
	"&sdot;": "⋅",
	"&sdotb;": "⊡",
	"&sdote;": "⩦",
	"&seArr;": "⇘",
	"&searhk;": "⤥",
	"&searr;": "↘",
	"&searrow;": "↘",
	"&sect": "§",
	"&sect;": "§",
	"&semi;": ";",
	"&seswar;": "⤩",
	"&setminus;": "∖",
	"&setmn;": "∖",
	"&sext;": "✶",
	"&sfr;": "𝔰",
	"&sfrown;": "⌢",
	"&sharp;": "♯",
	"&shchcy;": "щ",
	"&shcy;": "ш",
	"&shortmid;": "∣",
	"&shortparallel;": "∥",
	"&shy": "­",
	"&shy;": "­",
	"&sigma;": "σ",
	"&sigmaf;": "ς",
	"&sigmav;": "ς",
	"&sim;": "∼",
	"&simdot;": "⩪",
	"&sime;": "≃",
	"&simeq;": "≃",
	"&simg;": "⪞",
	"&simgE;": "⪠",
	"&siml;": "⪝",
	"&simlE;": "⪟",
	"&simne;": "≆",
	"&simplus;": "⨤",
	"&simrarr;": "⥲",
	"&slarr;": "←",
	"&smallsetminus;": "∖",
	"&smashp;": "⨳",
	"&smeparsl;": "⧤",
	"&smid;": "∣",
	"&smile;": "⌣",
	"&smt;": "⪪",
	"&smte;": "⪬",
	"&smtes;": "⪬︀",
	"&softcy;": "ь",
	"&sol;": "/",
	"&solb;": "⧄",
	"&solbar;": "⌿",
	"&sopf;": "𝕤",
	"&spades;": "♠",
	"&spadesuit;": "♠",
	"&spar;": "∥",
	"&sqcap;": "⊓",
	"&sqcaps;": "⊓︀",
	"&sqcup;": "⊔",
	"&sqcups;": "⊔︀",
	"&sqsub;": "⊏",
	"&sqsube;": "⊑",
	"&sqsubset;": "⊏",
	"&sqsubseteq;": "⊑",
	"&sqsup;": "⊐",
	"&sqsupe;": "⊒",
	"&sqsupset;": "⊐",
	"&sqsupseteq;": "⊒",
	"&squ;": "□",
	"&square;": "□",
	"&squarf;": "▪",
	"&squf;": "▪",
	"&srarr;": "→",
	"&sscr;": "𝓈",
	"&ssetmn;": "∖",
	"&ssmile;": "⌣",
	"&sstarf;": "⋆",
	"&star;": "☆",
	"&starf;": "★",
	"&straightepsilon;": "ϵ",
	"&straightphi;": "ϕ",
	"&strns;": "¯",
	"&sub;": "⊂",
	"&subE;": "⫅",
	"&subdot;": "⪽",
	"&sube;": "⊆",
	"&subedot;": "⫃",
	"&submult;": "⫁",
	"&subnE;": "⫋",
	"&subne;": "⊊",
	"&subplus;": "⪿",
	"&subrarr;": "⥹",
	"&subset;": "⊂",
	"&subseteq;": "⊆",
	"&subseteqq;": "⫅",
	"&subsetneq;": "⊊",
	"&subsetneqq;": "⫋",
	"&subsim;": "⫇",
	"&subsub;": "⫕",
	"&subsup;": "⫓",
	"&succ;": "≻",
	"&succapprox;": "⪸",
	"&succcurlyeq;": "≽",
	"&succeq;": "⪰",
	"&succnapprox;": "⪺",
	"&succneqq;": "⪶",
	"&succnsim;": "⋩",
	"&succsim;": "≿",
	"&sum;": "∑",
	"&sung;": "♪",
	"&sup1": "¹",
	"&sup1;": "¹",
	"&sup2": "²",
	"&sup2;": "²",
	"&sup3": "³",
	"&sup3;": "³",
	"&sup;": "⊃",
	"&supE;": "⫆",
	"&supdot;": "⪾",
	"&supdsub;": "⫘",
	"&supe;": "⊇",
	"&supedot;": "⫄",
	"&suphsol;": "⟉",
	"&suphsub;": "⫗",
	"&suplarr;": "⥻",
	"&supmult;": "⫂",
	"&supnE;": "⫌",
	"&supne;": "⊋",
	"&supplus;": "⫀",
	"&supset;": "⊃",
	"&supseteq;": "⊇",
	"&supseteqq;": "⫆",
	"&supsetneq;": "⊋",
	"&supsetneqq;": "⫌",
	"&supsim;": "⫈",
	"&supsub;": "⫔",
	"&supsup;": "⫖",
	"&swArr;": "⇙",
	"&swarhk;": "⤦",
	"&swarr;": "↙",
	"&swarrow;": "↙",
	"&swnwar;": "⤪",
	"&szlig": "ß",
	"&szlig;": "ß",
	"&target;": "⌖",
	"&tau;": "τ",
	"&tbrk;": "⎴",
	"&tcaron;": "ť",
	"&tcedil;": "ţ",
	"&tcy;": "т",
	"&tdot;": "⃛",
	"&telrec;": "⌕",
	"&tfr;": "𝔱",
	"&there4;": "∴",
	"&therefore;": "∴",
	"&theta;": "θ",
	"&thetasym;": "ϑ",
	"&thetav;": "ϑ",
	"&thickapprox;": "≈",
	"&thicksim;": "∼",
	"&thinsp;": " ",
	"&thkap;": "≈",
	"&thksim;": "∼",
	"&thorn": "þ",
	"&thorn;": "þ",
	"&tilde;": "˜",
	"&times": "×",
	"&times;": "×",
	"&timesb;": "⊠",
	"&timesbar;": "⨱",
	"&timesd;": "⨰",
	"&tint;": "∭",
	"&toea;": "⤨",
	"&top;": "⊤",
	"&topbot;": "⌶",
	"&topcir;": "⫱",
	"&topf;": "𝕥",
	"&topfork;": "⫚",
	"&tosa;": "⤩",
	"&tprime;": "‴",
	"&trade;": "™",
	"&triangle;": "▵",
	"&triangledown;": "▿",
	"&triangleleft;": "◃",
	"&trianglelefteq;": "⊴",
	"&triangleq;": "≜",
	"&triangleright;": "▹",
	"&trianglerighteq;": "⊵",
	"&tridot;": "◬",
	"&trie;": "≜",
	"&triminus;": "⨺",
	"&triplus;": "⨹",
	"&trisb;": "⧍",
	"&tritime;": "⨻",
	"&trpezium;": "⏢",
	"&tscr;": "𝓉",
	"&tscy;": "ц",
	"&tshcy;": "ћ",
	"&tstrok;": "ŧ",
	"&twixt;": "≬",
	"&twoheadleftarrow;": "↞",
	"&twoheadrightarrow;": "↠",
	"&uArr;": "⇑",
	"&uHar;": "⥣",
	"&uacute": "ú",
	"&uacute;": "ú",
	"&uarr;": "↑",
	"&ubrcy;": "ў",
	"&ubreve;": "ŭ",
	"&ucirc": "û",
	"&ucirc;": "û",
	"&ucy;": "у",
	"&udarr;": "⇅",
	"&udblac;": "ű",
	"&udhar;": "⥮",
	"&ufisht;": "⥾",
	"&ufr;": "𝔲",
	"&ugrave": "ù",
	"&ugrave;": "ù",
	"&uharl;": "↿",
	"&uharr;": "↾",
	"&uhblk;": "▀",
	"&ulcorn;": "⌜",
	"&ulcorner;": "⌜",
	"&ulcrop;": "⌏",
	"&ultri;": "◸",
	"&umacr;": "ū",
	"&uml": "¨",
	"&uml;": "¨",
	"&uogon;": "ų",
	"&uopf;": "𝕦",
	"&uparrow;": "↑",
	"&updownarrow;": "↕",
	"&upharpoonleft;": "↿",
	"&upharpoonright;": "↾",
	"&uplus;": "⊎",
	"&upsi;": "υ",
	"&upsih;": "ϒ",
	"&upsilon;": "υ",
	"&upuparrows;": "⇈",
	"&urcorn;": "⌝",
	"&urcorner;": "⌝",
	"&urcrop;": "⌎",
	"&uring;": "ů",
	"&urtri;": "◹",
	"&uscr;": "𝓊",
	"&utdot;": "⋰",
	"&utilde;": "ũ",
	"&utri;": "▵",
	"&utrif;": "▴",
	"&uuarr;": "⇈",
	"&uuml": "ü",
	"&uuml;": "ü",
	"&uwangle;": "⦧",
	"&vArr;": "⇕",
	"&vBar;": "⫨",
	"&vBarv;": "⫩",
	"&vDash;": "⊨",
	"&vangrt;": "⦜",
	"&varepsilon;": "ϵ",
	"&varkappa;": "ϰ",
	"&varnothing;": "∅",
	"&varphi;": "ϕ",
	"&varpi;": "ϖ",
	"&varpropto;": "∝",
	"&varr;": "↕",
	"&varrho;": "ϱ",
	"&varsigma;": "ς",
	"&varsubsetneq;": "⊊︀",
	"&varsubsetneqq;": "⫋︀",
	"&varsupsetneq;": "⊋︀",
	"&varsupsetneqq;": "⫌︀",
	"&vartheta;": "ϑ",
	"&vartriangleleft;": "⊲",
	"&vartriangleright;": "⊳",
	"&vcy;": "в",
	"&vdash;": "⊢",
	"&vee;": "∨",
	"&veebar;": "⊻",
	"&veeeq;": "≚",
	"&vellip;": "⋮",
	"&verbar;": "|",
	"&vert;": "|",
	"&vfr;": "𝔳",
	"&vltri;": "⊲",
	"&vnsub;": "⊂⃒",
	"&vnsup;": "⊃⃒",
	"&vopf;": "𝕧",
	"&vprop;": "∝",
	"&vrtri;": "⊳",
	"&vscr;": "𝓋",
	"&vsubnE;": "⫋︀",
	"&vsubne;": "⊊︀",
	"&vsupnE;": "⫌︀",
	"&vsupne;": "⊋︀",
	"&vzigzag;": "⦚",
	"&wcirc;": "ŵ",
	"&wedbar;": "⩟",
	"&wedge;": "∧",
	"&wedgeq;": "≙",
	"&weierp;": "℘",
	"&wfr;": "𝔴",
	"&wopf;": "𝕨",
	"&wp;": "℘",
	"&wr;": "≀",
	"&wreath;": "≀",
	"&wscr;": "𝓌",
	"&xcap;": "⋂",
	"&xcirc;": "◯",
	"&xcup;": "⋃",
	"&xdtri;": "▽",
	"&xfr;": "𝔵",
	"&xhArr;": "⟺",
	"&xharr;": "⟷",
	"&xi;": "ξ",
	"&xlArr;": "⟸",
	"&xlarr;": "⟵",
	"&xmap;": "⟼",
	"&xnis;": "⋻",
	"&xodot;": "⨀",
	"&xopf;": "𝕩",
	"&xoplus;": "⨁",
	"&xotime;": "⨂",
	"&xrArr;": "⟹",
	"&xrarr;": "⟶",
	"&xscr;": "𝓍",
	"&xsqcup;": "⨆",
	"&xuplus;": "⨄",
	"&xutri;": "△",
	"&xvee;": "⋁",
	"&xwedge;": "⋀",
	"&yacute": "ý",
	"&yacute;": "ý",
	"&yacy;": "я",
	"&ycirc;": "ŷ",
	"&ycy;": "ы",
	"&yen": "¥",
	"&yen;": "¥",
	"&yfr;": "𝔶",
	"&yicy;": "ї",
	"&yopf;": "𝕪",
	"&yscr;": "𝓎",
	"&yucy;": "ю",
	"&yuml": "ÿ",
	"&yuml;": "ÿ",
	"&zacute;": "ź",
	"&zcaron;": "ž",
	"&zcy;": "з",
	"&zdot;": "ż",
	"&zeetrf;": "ℨ",
	"&zeta;": "ζ",
	"&zfr;": "𝔷",
	"&zhcy;": "ж",
	"&zigrarr;": "⇝",
	"&zopf;": "𝕫",
	"&zscr;": "𝓏",
	"&zwj;": "‍",
	"&zwnj;": "‌"
};
// node_modules/.pnpm/postal-mime@4.3.0/node_modules/postal-mime/dist/esm/text-format.js
var C1_ENTITY_REPLACEMENTS = /* @__PURE__ */ new Map([
	[128, 8364],
	[130, 8218],
	[131, 402],
	[132, 8222],
	[133, 8230],
	[134, 8224],
	[135, 8225],
	[136, 710],
	[137, 8240],
	[138, 352],
	[139, 8249],
	[140, 338],
	[142, 381],
	[145, 8216],
	[146, 8217],
	[147, 8220],
	[148, 8221],
	[149, 8226],
	[150, 8211],
	[151, 8212],
	[152, 732],
	[153, 8482],
	[154, 353],
	[155, 8250],
	[156, 339],
	[158, 382],
	[159, 376]
]);
function decodeHTMLEntities(str) {
	return str.replace(/&(#\d+|#x[a-f0-9]+|[a-z]+\d*);?/gi, (match, entity) => {
		if (typeof htmlEntities[match] === "string") return htmlEntities[match];
		if (entity.charAt(0) !== "#" || match.charAt(match.length - 1) !== ";") return match;
		let codePoint;
		if (entity.charAt(1).toLowerCase() === "x") codePoint = parseInt(entity.slice(2), 16);
		else codePoint = parseInt(entity.slice(1), 10);
		let output = "";
		if (codePoint === 0 || codePoint >= 55296 && codePoint <= 57343 || codePoint > 1114111) return "�";
		codePoint = C1_ENTITY_REPLACEMENTS.get(codePoint) ?? codePoint;
		if (codePoint > 65535) {
			codePoint -= 65536;
			output += String.fromCharCode(codePoint >>> 10 & 1023 | 55296);
			codePoint = 56320 | codePoint & 1023;
		}
		output += String.fromCharCode(codePoint);
		return output;
	});
}
var hexByte = (value) => value.toString(16).toUpperCase().padStart(2, "0");
function escapeHtml(str) {
	return str.trim().replace(/[<>"'?&]/g, (c) => "&#x" + hexByte(c.charCodeAt(0)) + ";");
}
var MAILTO_UNSAFE = /[^A-Za-z0-9\-._~!$'()*+,;:@]+/g;
var PERCENT_ENCODED = Array.from({ length: 256 }, (_, byte) => "%" + hexByte(byte));
function encodeMailto(address) {
	return address.replace(MAILTO_UNSAFE, (run) => Array.from(textEncoder.encode(run), (byte) => PERCENT_ENCODED[byte]).join(""));
}
function textToHtml(str) {
	return "<div>" + escapeHtml(str).replace(/\n/g, "<br />") + "</div>";
}
/**
* Returns a function that finds the next match of a global regex at or after a position.
*
* Callers only ever ask about positions that move forward, so a match stays the answer
* until a position passes it, and no match stays the answer for good. That way every part
* of the string is scanned once, however many times it is asked about.
*
* @param str String to search
* @param regex Global regex to look for
* @return `pos => match` of the next match, or null if there is none
*/
function createFinder(str, regex) {
	let searchedFrom = 1e400;
	let found = null;
	return (pos) => {
		if (pos < searchedFrom || found && pos > found.index) {
			regex.lastIndex = pos;
			found = regex.exec(str);
			searchedFrom = pos;
		}
		return found;
	};
}
/**
* Runs `process` on the text up to and including the last `>` and appends the rest as is,
* for a pass whose every match ends at a `>`. The text after the last `>` can never match
* and is where a failing pattern rescans to the end from each candidate.
*
* @param str String to process
* @param process The pass to run
* @return Processed string
*/
function throughLastTag(str, process) {
	const end = str.lastIndexOf(">") + 1;
	return process(str.slice(0, end)) + str.slice(end);
}
/**
* `str.replace(pattern, replacement)` for a pattern shaped like `<tag\b[^>]*>`.
*
* Such a pattern only fails at a candidate that has no `>` after it, so the text after
* the last `>` can never match and is where every rescan happened. Leaving it out keeps
* the native replace, and its speed, for everything else.
*
* @param str String to process
* @param pattern Global regex that ends on the first `>` after its start
* @param replacement Replacement text
* @return Processed string
*/
function replaceClosedTags(str, pattern, replacement) {
	return throughLastTag(str, (head) => head.replace(pattern, replacement));
}
/**
* `str.replace(pattern, replacement)` for a tag pattern that may fail even when a `>`
* follows, like `<a\b[^>]*href...>`, or that runs on past its `>`.
*
* A candidate with no `>` after it ends the search, since no later candidate can close
* either. A candidate that does not match skips every other candidate before the same
* `>`, since those see the same tag body and fail the same way.
*
* @param str String to process
* @param prefix Global regex for the start of a candidate, which can not contain `>`
* @param pattern The whole pattern as a sticky regex
* @param replacement Function given the match and its groups
* @return Processed string
*/
function replaceTags(str, prefix, pattern, replacement) {
	const parts = [];
	let copied = 0;
	let searchFrom = 0;
	while (true) {
		prefix.lastIndex = searchFrom;
		const candidate = prefix.exec(str);
		if (!candidate) break;
		const start = candidate.index;
		const gt = str.indexOf(">", start);
		if (gt < 0) break;
		pattern.lastIndex = start;
		const match = pattern.exec(str);
		if (!match) {
			searchFrom = gt + 1;
			continue;
		}
		parts.push(str.slice(copied, start), replacement(...match));
		copied = searchFrom = start + match[0].length;
	}
	parts.push(str.slice(copied));
	return parts.join("");
}
/**
* `str.replace(pattern, replacement)` for a pattern like `<!--.*?-->` or
* `<script\b[^>]*>.*?<\/script\b[^>]*>`, ie. an opener and a closer, either of which may
* continue with `[^>]*>`, and a lazy `.*?` between them. The engine rescans to the end of
* the input for every opener that is not closed.
*
* @param str String to process
* @param open Global regex for the opener
* @param openToGt Whether the opener continues with `[^>]*>`
* @param close Global regex for the closer
* @param closeToGt Whether the closer continues with `[^>]*>`
* @param replacement Replacement text
* @return Processed string
*/
function replaceBlocks(str, open, openToGt, close, closeToGt, replacement) {
	const nextGt = createFinder(str, />/g);
	const nextClose = createFinder(str, close);
	const parts = [];
	let copied = 0;
	let searchFrom = 0;
	while (true) {
		open.lastIndex = searchFrom;
		const opener = open.exec(str);
		if (!opener) break;
		const start = opener.index;
		searchFrom = start + 1;
		let from = start + opener[0].length;
		if (openToGt) {
			const gt = nextGt(from);
			if (!gt) break;
			from = gt.index + 1;
		}
		const closer = nextClose(from);
		if (!closer) break;
		let end = closer.index + closer[0].length;
		if (closeToGt) {
			const gt = nextGt(end);
			if (!gt) break;
			end = gt.index + 1;
		}
		parts.push(str.slice(copied, start), replacement);
		copied = searchFrom = end;
	}
	parts.push(str.slice(copied));
	return parts.join("");
}
/**
* `str.replace(pattern, '')` for `^.*<tag\b[^>]*>`, ie. drops everything up to and
* including the last such tag.
*
* @param str String to process
* @param prefix Global regex for the start of the tag, which can not contain `>`
* @return Processed string
*/
function stripThroughLastTag(str, prefix) {
	const limit = str.lastIndexOf(">");
	let last = -1;
	prefix.lastIndex = 0;
	let match;
	while ((match = prefix.exec(str)) && match.index < limit) last = match.index;
	return last < 0 ? str : str.slice(str.indexOf(">", last) + 1);
}
/**
* `str.replace(pattern, '')` for `<tag\b[^>]*>.*$`, ie. drops the first such tag that is
* closed, and everything after it.
*
* @param str String to process
* @param prefix Global regex for the start of the tag, which can not contain `>`
* @return Processed string
*/
function stripFromFirstTag(str, prefix) {
	prefix.lastIndex = 0;
	const match = prefix.exec(str);
	return match && match.index < str.lastIndexOf(">") ? str.slice(0, match.index) : str;
}
function htmlToText(str) {
	str = str.replace(/\r\n|[\n\r\u2028\u2029]/g, "");
	str = replaceBlocks(str, /<!--/g, false, /-->/g, false, " ");
	str = replaceClosedTags(str, /<br\b[^>]*>/gi, "\n");
	str = replaceClosedTags(str, /<\/?(p|div|table|tr|td|th)\b[^>]*>/gi, "\n\n");
	str = replaceBlocks(str, /<script\b/gi, true, /<\/script\b/gi, true, " ");
	str = replaceBlocks(str, /<style\b/gi, true, /<\/style\b/gi, true, " ");
	str = stripThroughLastTag(str, /<body\b/gi);
	str = stripThroughLastTag(str, /<\/head\b/gi);
	str = stripThroughLastTag(str, /<!doctype\b/gi);
	str = stripFromFirstTag(str, /<\/body\b/gi);
	str = stripFromFirstTag(str, /<\/html\b/gi);
	str = throughLastTag(str, (head) => replaceTags(head, /<a\b/gi, /<a\b[^>]*href\s*=\s*["']?([^\s"']+)[^>]*>/iy, (match, href) => ` (${href}) `));
	str = replaceClosedTags(str, /<\/?(span|em|i|strong|b|u|a)\b[^>]*>/gi, "");
	str = replaceTags(str, /<li\b/gi, /<li\b[^>]*>[\n\u0001\s]*/iy, () => "* ");
	str = replaceClosedTags(str, /<hr\b[^>]*>/g, "\n-------------\n");
	str = replaceClosedTags(str, /<[^>]*>/g, " ");
	str = str.replace(/\u0001/g, "\n").replace(/[ \t]+/g, " ").replace(/^\s+$/gm, "").replace(/\n\n+/g, "\n\n").replace(/^\n+/, "\n").replace(/\n+$/, "\n");
	str = decodeHTMLEntities(str);
	return str;
}
var dateFormatter = null;
function formatDate(date) {
	if (typeof Intl === "undefined") return date;
	const parsed = new Date(date);
	if (isNaN(parsed.getTime())) return date;
	dateFormatter ??= new Intl.DateTimeFormat("default", {
		year: "numeric",
		month: "numeric",
		day: "numeric",
		hour: "numeric",
		minute: "numeric",
		second: "numeric",
		hour12: false
	});
	return dateFormatter.format(parsed);
}
function formatTextAddress(address) {
	return (address.name ? [address.name, `<${address.address}>`] : [address.address]).join(" ");
}
function formatTextAddresses(addresses) {
	let parts = [];
	let processAddress = (address, partCounter) => {
		if (partCounter) parts.push(", ");
		if (address.group) {
			let groupStart = `${address.name}:`;
			let groupEnd = `;`;
			parts.push(groupStart);
			address.group.forEach(processAddress);
			parts.push(groupEnd);
		} else parts.push(formatTextAddress(address));
	};
	addresses.forEach(processAddress);
	return parts.join("");
}
function formatHtmlAddress(address) {
	return `<a href="mailto:${escapeHtml(encodeMailto(address.address))}" class="postal-email-address">${escapeHtml(address.name || `<${address.address}>`)}</a>`;
}
function formatHtmlAddresses(addresses) {
	let parts = [];
	let processAddress = (address, partCounter) => {
		if (partCounter) parts.push("<span class=\"postal-email-address-separator\">, </span>");
		if (address.group) {
			let groupStart = `<span class="postal-email-address-group">${escapeHtml(address.name)}:</span>`;
			let groupEnd = `<span class="postal-email-address-group">;</span>`;
			parts.push(groupStart);
			address.group.forEach(processAddress);
			parts.push(groupEnd);
		} else parts.push(formatHtmlAddress(address));
	};
	addresses.forEach(processAddress);
	return parts.join(" ");
}
function foldLines(str, lineLength, afterSpace) {
	str = (str || "").toString();
	lineLength = lineLength || 76;
	let pos = 0, len = str.length, result = "", line, match;
	while (pos < len) {
		line = str.slice(pos, pos + lineLength);
		if (line.length < lineLength) {
			result += line;
			break;
		}
		if (match = line.match(/^[^\n\r]*(\r?\n|\r)/)) {
			line = match[0];
			result += line;
			pos += line.length;
			continue;
		} else if ((match = line.match(/(\s+)[^\s]*$/)) && match[0].length - (afterSpace ? (match[1] || "").length : 0) < line.length) line = line.slice(0, line.length - (match[0].length - (afterSpace ? (match[1] || "").length : 0)));
		else if (match = str.slice(pos + line.length).match(/^[^\s]+(\s*)/)) line = line + match[0].slice(0, match[0].length - (!afterSpace ? (match[1] || "").length : 0));
		result += line;
		pos += line.length;
		if (pos < len) result += "\r\n";
	}
	return result;
}
function formatTextHeader(message) {
	let rows = [];
	if (message.from) rows.push({
		key: "From",
		val: formatTextAddresses([message.from])
	});
	if (message.subject) rows.push({
		key: "Subject",
		val: message.subject
	});
	if (message.date) rows.push({
		key: "Date",
		val: formatDate(message.date)
	});
	if (message.to && message.to.length) rows.push({
		key: "To",
		val: formatTextAddresses(message.to)
	});
	if (message.cc && message.cc.length) rows.push({
		key: "Cc",
		val: formatTextAddresses(message.cc)
	});
	if (message.bcc && message.bcc.length) rows.push({
		key: "Bcc",
		val: formatTextAddresses(message.bcc)
	});
	let maxKeyLength = rows.map((r) => r.key.length).reduce((acc, cur) => {
		return cur > acc ? cur : acc;
	}, 0);
	const lines = rows.flatMap((row) => {
		let sepLen = maxKeyLength - row.key.length;
		let prefix = `${row.key}: ${" ".repeat(sepLen)}`;
		let emptyPrefix = `${" ".repeat(row.key.length + 1)} ${" ".repeat(sepLen)}`;
		return foldLines(row.val, 80, true).split(/\r?\n/).map((line) => line.trim()).map((line, i) => `${i ? emptyPrefix : prefix}${line}`);
	});
	let maxLineLength = lines.map((r) => r.length).reduce((acc, cur) => {
		return cur > acc ? cur : acc;
	}, 0);
	let lineMarker = "-".repeat(maxLineLength);
	return `
${lineMarker}
${lines.join("\n")}
${lineMarker}
`;
}
function formatHtmlHeader(message) {
	let rows = [];
	if (message.from) rows.push(`<div class="postal-email-header-key">From</div><div class="postal-email-header-value">${formatHtmlAddresses([message.from])}</div>`);
	if (message.subject) rows.push(`<div class="postal-email-header-key">Subject</div><div class="postal-email-header-value postal-email-header-subject">${escapeHtml(message.subject)}</div>`);
	if (message.date) rows.push(`<div class="postal-email-header-key">Date</div><div class="postal-email-header-value postal-email-header-date" data-date="${escapeHtml(message.date)}">${escapeHtml(formatDate(message.date))}</div>`);
	if (message.to && message.to.length) rows.push(`<div class="postal-email-header-key">To</div><div class="postal-email-header-value">${formatHtmlAddresses(message.to)}</div>`);
	if (message.cc && message.cc.length) rows.push(`<div class="postal-email-header-key">Cc</div><div class="postal-email-header-value">${formatHtmlAddresses(message.cc)}</div>`);
	if (message.bcc && message.bcc.length) rows.push(`<div class="postal-email-header-key">Bcc</div><div class="postal-email-header-value">${formatHtmlAddresses(message.bcc)}</div>`);
	return `<div class="postal-email-header">${rows.length ? "<div class=\"postal-email-header-row\">" : ""}${rows.join("</div>\n<div class=\"postal-email-header-row\">")}${rows.length ? "</div>" : ""}</div>`;
}
// node_modules/.pnpm/postal-mime@4.3.0/node_modules/postal-mime/dist/esm/address-parser.js
var ATOM = 1;
var QUOTED = 2;
var LITERAL = 3;
/** Unicode whitespace, invisible and bidi characters: atext per RFC 6532, read differently everywhere */
var ODD = 4;
/** An unterminated quoted string or comment, always runs to the end of the field */
var BAD = 5;
var GAP_WSP = 1;
var GAP_COMMENT = 2;
/** A control character, or a line break that is no fold */
var GAP_HARD = 4;
/** A control character other than a line break */
var GAP_CONTROL = 8;
var AT = 64;
var DOT = 46;
var LT = 60;
var GT = 62;
var COMMA = 44;
var COLON = 58;
var SEMICOLON = 59;
var SPECIALS = "()<>[]:;@\\,.\"";
/** See ODD */
var ODD_CHAR = /[\s\u0080-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/;
/** The literals SMTP can use: IPv4, IPv6 and "tag:content" (RFC 5321 4.1.3), dtext narrowed to what those need */
var LITERAL_CHAR = /[A-Za-z0-9.:-]/;
var DOT_ATOM = /^[^\s"(),.:;<>@[\\\]\x00-\x1f\x7f]+(?:\.[^\s"(),.:;<>@[\\\]\x00-\x1f\x7f]+)*$/;
var CONTROL_CHAR = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/;
/** Whether a local part can go without quotes and still read back as the same address */
function isDotAtom(text) {
	return DOT_ATOM.test(text) && !ODD_CHAR.test(text);
}
/** Wraps a value into a quoted-string */
function quoteString(value) {
	return "\"" + value.replace(/["\\]/g, "\\$&") + "\"";
}
/** The tokens of a field, kept as offsets into it so that a list of many short entries stays cheap */
var Tokens = class {
	constructor(str) {
		this.count = 0;
		/** Gap behind the last token */
		this.tail = 0;
		/** kind, start, end, gap in front */
		this.slots = /* @__PURE__ */ new Int32Array(32);
		/** token index the comment sits in front of, start, end */
		this.comments = [];
		this.str = str;
	}
	push(kind, start, end, gap) {
		const at = this.count * 4;
		if (at + 4 > this.slots.length) {
			const grown = new Int32Array(this.slots.length * 2);
			grown.set(this.slots);
			this.slots = grown;
		}
		this.slots[at] = kind;
		this.slots[at + 1] = start;
		this.slots[at + 2] = end;
		this.slots[at + 3] = gap;
		this.count++;
	}
	kind(i) {
		return i < this.count ? this.slots[i * 4] : 0;
	}
	start(i) {
		return this.slots[i * 4 + 1];
	}
	end(i) {
		return this.slots[i * 4 + 2];
	}
	gap(i) {
		return i < this.count ? this.slots[i * 4 + 3] : this.tail;
	}
	text(i) {
		return this.str.slice(this.start(i), this.end(i));
	}
};
/** Length of the line break at an offset when it is a fold, CRLF or a bare LF with WSP behind it (RFC 5322 3.2.2), 0 otherwise */
function foldLength(str, i) {
	if (str.charCodeAt(i) === 13 && str.charCodeAt(i + 1) !== 10) return 0;
	const next = str.charCodeAt(i) === 13 ? i + 2 : i + 1;
	const code = str.charCodeAt(next);
	return code === 32 || code === 9 ? next - i : 0;
}
/** Offset just past the closer of a quoted string or a comment, -1 when it is never closed */
function skipDelimited(str, i) {
	const quoted = str.charCodeAt(i) === 34;
	let depth = 1;
	for (i++; i < str.length; i++) {
		const code = str.charCodeAt(i);
		if (code === 92) i++;
		else if (quoted ? code === 34 : code === 41) {
			if (!--depth) return i + 1;
		} else if (!quoted && code === 40) depth++;
	}
	return -1;
}
/** Offset just past the ']' of an address literal, -1 when it is none that SMTP can use */
function skipLiteral(str, i) {
	const inner = (at) => {
		while (str[at] === " " || str[at] === "	") at++;
		return at;
	};
	const from = inner(i + 1);
	let to = from;
	while (to < str.length && LITERAL_CHAR.test(str[to])) to++;
	const close = inner(to);
	return to > from && str[close] === "]" ? close + 1 : -1;
}
/** Whether a stretch holds a control character or a line break that is no fold */
function hasHardBreak(str, from, to) {
	for (let i = from; i < to; i++) {
		const code = str.charCodeAt(i);
		if (code === 13 || code === 10) {
			const fold = foldLength(str, i);
			if (!fold) return true;
			i += fold - 1;
		} else if (code < 32 && code !== 9 || code === 127) return true;
	}
	return false;
}
/** The only place that looks at characters. Every rule about quoting and nesting lives here, once. */
function tokenize(str) {
	const tokens = new Tokens(str);
	const len = str.length;
	let gap = 0;
	let i = 0;
	const push = (kind, end) => {
		tokens.push(kind, i, end, gap);
		gap = 0;
		i = end;
	};
	while (i < len) {
		const code = str.charCodeAt(i);
		if (code === 32 || code === 9) {
			gap |= GAP_WSP;
			i++;
		} else if (code === 13 || code === 10) {
			const fold = foldLength(str, i);
			gap |= fold ? GAP_WSP : 5;
			i += fold || 1;
		} else if (code < 32 || code === 127) {
			gap |= 12;
			i++;
		} else if (code === 40) {
			const end = skipDelimited(str, i);
			if (end < 0) push(BAD, len);
			else {
				tokens.comments.push(tokens.count, i, end);
				gap |= hasHardBreak(str, i, end) ? 6 : GAP_COMMENT;
				i = end;
			}
		} else if (code === 34) {
			const end = skipDelimited(str, i);
			push(end < 0 ? BAD : QUOTED, end < 0 ? len : end);
		} else if (code === 91 && tokens.count && tokens.kind(tokens.count - 1) === AT) {
			const end = skipLiteral(str, i);
			push(end < 0 ? code : LITERAL, end < 0 ? i + 1 : end);
		} else if (SPECIALS.includes(str[i])) push(code, i + 1);
		else {
			const odd = code >= 128 && ODD_CHAR.test(str[i]);
			let end = i + 1;
			while (end < len) {
				const next = str.charCodeAt(end);
				if (next <= 32 || next === 127 || SPECIALS.includes(str[end]) || (next >= 128 && ODD_CHAR.test(str[end])) !== odd) break;
				end++;
			}
			push(odd ? ODD : ATOM, end);
		}
	}
	tokens.tail = gap;
	return tokens;
}
/** Value of a quoted string or a comment: the delimiters, escapes and control characters are no part of it */
function unquote(text) {
	return text.slice(1, -1).replace(/\\([\s\S])/g, "$1").replace(/\r?\n(?=[ \t])/g, "").replace(/[\r\n]+/g, " ").replace(/[\x00-\x08\x0b-\x1f\x7f]+/g, "");
}
function collapse(text) {
	return text.replace(/[\x00-\x08\x0e-\x1f\x7f]+/g, "").replace(/\s+/g, " ").trim();
}
/**
* Whether an address reads differently once compatibility mapping is applied to it, which is
* what happens to a domain on its way to DNS (UTS #46): U+FF20 becomes an '@', and U+3002 a
* dot, while U+00AD is dropped, and both may leave an empty label behind
*/
function changesWhenMapped(spec) {
	if (!/[^\x00-\x7f]/.test(spec.local + spec.domain)) return false;
	const delimiters = (spec.local + spec.domain).replace(/[\x00-\x7f]+/g, "").normalize("NFKC");
	const domain = spec.domain.normalize("NFKC").replace(/\p{Default_Ignorable_Code_Point}+/gu, "").replace(/\u3002/g, ".");
	return /[\s"(),:;<>@[\\\]]/.test(delimiters) || /^\.|\.\.|\.$/.test(domain);
}
var Parser = class {
	constructor(str) {
		/** Cursor of comments() */
		this.commentAt = 0;
		this.tokens = tokenize(str);
	}
	/** Gap in front of a token of a range, there is none past the end of it */
	gapWithin(i, to) {
		return i < to ? this.tokens.gap(i) : 0;
	}
	/** local-part = word *("." word), up to and with the '@'. Doubled and trailing dots are read over when all words are atoms */
	localPart(i, to) {
		const t = this.tokens;
		const words = [];
		let gaps = 0;
		let quoted = false;
		let doubledDots = false;
		for (;;) {
			const kind = i < to ? t.kind(i) : 0;
			if (kind === ATOM || kind === QUOTED) {
				if (kind === QUOTED && hasHardBreak(t.str, t.start(i), t.end(i))) return null;
				quoted = quoted || kind === QUOTED;
				words.push(kind === QUOTED ? unquote(t.text(i)) : t.text(i));
				gaps |= this.gapWithin(++i, to);
			} else if (words.length && (kind === DOT || kind === AT)) {
				words.push("");
				doubledDots = true;
			} else return null;
			const separator = i < to ? t.kind(i) : 0;
			if (separator !== DOT && separator !== AT || doubledDots && quoted) return null;
			gaps |= this.gapWithin(++i, to);
			if (separator === AT) {
				const local = words.join(".");
				return {
					next: i,
					text: doubledDots || isDotAtom(local) ? local : quoteString(local),
					gaps,
					tolerated: doubledDots
				};
			}
		}
	}
	/** domain = domain-literal / atom *("." atom). A dot at the very end of the range is read over */
	domain(i, to) {
		const t = this.tokens;
		if (i < to && t.kind(i) === LITERAL) return {
			next: i + 1,
			text: t.text(i).replace(/[ \t]+/g, ""),
			gaps: 0,
			tolerated: false
		};
		let text = "";
		let gaps = 0;
		while (i < to && t.kind(i) === ATOM) {
			text += t.text(i++);
			if (i >= to || t.kind(i) !== DOT) return {
				next: i,
				text,
				gaps,
				tolerated: false
			};
			gaps |= t.gap(i);
			if (i + 1 === to && !t.gap(i)) return {
				next: to,
				text,
				gaps,
				tolerated: true
			};
			text += ".";
			gaps |= this.gapWithin(++i, to);
		}
		return null;
	}
	/**
	* addr-spec = local-part "@" domain (RFC 5322 3.4.1), obs-local-part and obs-domain included.
	* The one definition of an address: every form goes through here. null when it does not match.
	*/
	addrSpec(from, to) {
		const local = this.localPart(from, to);
		const domain = local && this.domain(local.next, to);
		if (!local || !domain) return null;
		const gaps = local.gaps | domain.gaps;
		const tolerated = local.tolerated || domain.tolerated;
		if (gaps & GAP_HARD || tolerated && (gaps || local.text.startsWith("\""))) return null;
		return {
			next: domain.next,
			local: local.text,
			domain: domain.text,
			compact: !gaps,
			tolerated
		};
	}
	/** Narrows a range to what is left once the invisible characters at its edges are taken off */
	trim(from, to) {
		const t = this.tokens;
		while (from < to && t.kind(from) === ODD) from++;
		while (to > from && t.kind(to - 1) === ODD) to--;
		return [from, to];
	}
	/** The addr-spec that takes up all of a range, null when there is none */
	whole(from, to) {
		const spec = this.addrSpec(from, to);
		return spec && spec.next === to && !changesWhenMapped(spec) ? spec : null;
	}
	/**
	* Start of the last '@' of a range together with what is written up against the front of it,
	* -1 unless whitespace parts it from a word in front
	*/
	lastWordWithAt(from, to) {
		const t = this.tokens;
		let start = to - 1;
		while (start >= from && t.kind(start) !== AT) start--;
		while (start > from && !t.gap(start) && [
			ATOM,
			QUOTED,
			DOT
		].includes(t.kind(start - 1))) start--;
		return start > from && t.gap(start) & GAP_WSP && !(t.gap(start) & GAP_HARD) && [
			ATOM,
			QUOTED,
			LITERAL
		].includes(t.kind(start - 1)) ? start : -1;
	}
	/**
	* Reads a range that has to be an address as a whole, loose words in front of it aside
	*
	* @return The address with the range of the words in front of it, null when there is none
	*/
	content(first, end) {
		const [from, to] = this.trim(first, end);
		const spec = this.whole(from, to);
		if (spec) return {
			address: `${spec.local}@${spec.domain}`,
			leadFrom: from,
			leadTo: from
		};
		const start = this.lastWordWithAt(from, to);
		const last = start > from ? this.whole(start, to) : null;
		if (!last || !last.compact || last.tolerated) return null;
		const address = `${last.local}@${last.domain}`;
		if (!this.namesDomain(from, start)) return {
			address,
			leadFrom: from,
			leadTo: start
		};
		return this.onlyRepeats(from, start, last) ? {
			address,
			leadFrom: start,
			leadTo: start
		} : null;
	}
	/** Whether unquoted text holds an '@' with something behind it a reader could take for a domain */
	namesDomain(from, to) {
		const t = this.tokens;
		for (let i = from; i < to; i++) if (t.kind(i) === AT && i + 1 < to) return true;
		return false;
	}
	/** Whether a range holds nothing but '>' */
	onlyClosers(from, to) {
		while (from < to && this.tokens.kind(from) === GT) from++;
		return from === to;
	}
	/** Whether a range only spells an address again, any number of times */
	onlyRepeats(from, to, spec) {
		while (from < to) {
			const again = this.addrSpec(from, to);
			if (!again || !again.compact || again.local !== spec.local || again.domain !== spec.domain) return false;
			from = again.next;
		}
		return true;
	}
	/** obs-route = *(CFWS / ",") "@" domain *("," [CFWS] ["@" domain]) ":" (RFC 5322 4.4). Offset past the ':', or i when there is none */
	route(i) {
		const t = this.tokens;
		let at = i;
		let seen = false;
		for (;;) if (t.kind(at) === COMMA) at++;
		else if (t.kind(at) === AT) {
			seen = true;
			at++;
			if (t.kind(at) === LITERAL) at++;
			else while (t.kind(at) === ATOM) {
				at++;
				if (t.kind(at) !== DOT) break;
				at++;
			}
		} else return seen && t.kind(at) === COLON ? at + 1 : i;
	}
	/** Display text of a range: words as they stand, quotes and comments taken out */
	name(from, to, brackets = true) {
		const t = this.tokens;
		const parts = [];
		for (let i = from; i < to; i++) {
			if (i > from && t.gap(i) & 3) parts.push(" ");
			if (brackets || t.kind(i) !== LT && t.kind(i) !== GT) parts.push(t.kind(i) === QUOTED ? unquote(t.text(i)) : t.text(i).replace(/\s+/g, " "));
		}
		return parts.join("").trim();
	}
	/** Comments of the entry that ends at token `to`. The cursor only moves forward */
	comments(to) {
		const list = this.tokens.comments;
		const found = [];
		while (this.commentAt < list.length && list[this.commentAt] <= to) {
			found.push(collapse(unquote(this.tokens.str.slice(list[this.commentAt + 1], list[this.commentAt + 2]))));
			this.commentAt += 3;
		}
		return found.filter((text) => text).join(" ");
	}
	/** The field as written between two separators */
	source(from, to) {
		const t = this.tokens;
		return t.str.slice(from ? t.end(from - 1) : 0, to < t.count ? t.start(to) : t.str.length);
	}
	/** An entry that names no mailbox, its text is kept as the name */
	refuse(from, to, comment) {
		const raw = this.source(from, to);
		if (from < to && raw.includes("@")) return {
			address: "",
			name: CONTROL_CHAR.test(raw) ? this.controlledName(from, to) : collapse(raw)
		};
		return {
			address: "",
			name: this.name(from, to, false) || comment
		};
	}
	/** Whether a range, or a gap at its edges, holds a control character. Comments do not count */
	hasControl(from, to) {
		const t = this.tokens;
		for (let i = from; i <= to; i++) if (t.gap(i) & GAP_CONTROL || i < to && t.kind(i) === QUOTED && CONTROL_CHAR.test(t.text(i))) return true;
		return false;
	}
	/** Name of an entry that is refused for a control character. Cleaned, its address would look like a valid one */
	controlledName(from, to) {
		const [first, last] = this.trim(from, to);
		const start = this.brackets(from, to)?.nameTo ?? this.lastWordWithAt(first, last);
		const name = this.name(from, start < 0 ? to : start);
		return decodeWords(name).includes("@") ? "" : name;
	}
	/** Finds the last '<' of an entry and what belongs to it, null when the entry has no '<' */
	brackets(from, to) {
		const t = this.tokens;
		let open = to - 1;
		while (open >= from && t.kind(open) !== LT) open--;
		if (open < from) return null;
		let nameTo = open;
		while (nameTo > from && t.kind(nameTo - 1) === LT) nameTo--;
		const start = this.route(open + 1);
		let close = start;
		while (close < to && t.kind(close) !== GT) close++;
		let next = close;
		while (next < to && (t.kind(next) === GT || t.kind(next) === ODD)) next++;
		return {
			nameTo,
			start,
			close,
			next
		};
	}
	/** The mailbox of an entry with angle brackets, null when it names none */
	bracketed({ nameTo, start, close, next }, from, to) {
		if (next < to || close === to && to !== this.tokens.count) return null;
		const read = this.content(start, close);
		return read && (!this.namesDomain(from, nameTo) || this.content(from, nameTo)?.address === read.address) ? read : null;
	}
	entry(from, to, comment) {
		if (from < to && this.tokens.kind(to - 1) === BAD) return this.refuse(from, to, comment);
		const brackets = this.brackets(from, to);
		if (!brackets && isEncodedWordsOnly(this.source(from, to).trim())) return {
			address: "",
			name: collapse(this.source(from, to))
		};
		if (this.hasControl(brackets ? brackets.start : from, brackets ? brackets.close : to)) return {
			address: "",
			name: this.controlledName(from, to)
		};
		const read = brackets ? this.bracketed(brackets, from, to) : this.content(from, to);
		if (!read) return this.refuse(from, to, comment);
		const name = [brackets ? this.name(from, brackets.nameTo) : "", this.name(read.leadFrom, read.leadTo)].filter((text) => text).join(" ") || comment;
		return {
			address: read.address,
			name: name === read.address ? "" : name
		};
	}
	/** address-list, obs-addr-list, group, and ';' as a separator outside of groups */
	list() {
		const t = this.tokens;
		const result = [];
		let group = null;
		let from = 0;
		/** Nothing but words so far, which is what a group name is made of (display-name in RFC 5322 3.4) */
		let phrase = true;
		let afterGroup = false;
		/** Plain name-only entries waiting for the mailbox they are a piece of the name of: Joe Foo, PhD <joe@example.com> */
		let fragments = [];
		for (let i = 0; i <= t.count; i++) {
			const kind = t.kind(i);
			if (i < t.count) {
				if (kind === LT) {
					phrase = false;
					i = this.route(i + 1) - 1;
					continue;
				} else if (kind !== COMMA && kind !== SEMICOLON && (kind !== COLON || !phrase)) {
					phrase = phrase && kind !== AT;
					continue;
				}
			}
			const comment = this.comments(i);
			const target = group ? group.group : result;
			if (kind === COLON) {
				fragments = [];
				if (!group) {
					group = {
						name: this.name(from, i) || comment,
						group: []
					};
					result.push(group);
				}
				afterGroup = false;
			} else if (i > from && result.length && this.onlyClosers(from, i)) fragments = [];
			else if (i > from || comment && !afterGroup) {
				const entry = this.entry(from, i, comment);
				if (entry.address && entry.name && fragments.length && t.kind(from) !== LT) {
					entry.name = fragments.map((fragment) => fragment.name).concat(entry.name).join(", ");
					target.length -= fragments.length;
				}
				if (entry.address || !entry.name || this.source(from, i).includes("@")) fragments = [];
				else fragments.push(entry);
				target.push(entry);
				afterGroup = false;
			}
			if (kind === SEMICOLON && group) {
				group = null;
				fragments = [];
				afterGroup = true;
			}
			from = i + 1;
			phrase = true;
		}
		return result;
	}
};
/** Decodes the encoded words of a mailbox name */
function decodeName(entry) {
	const name = decodeWords(entry.name);
	return {
		address: entry.address,
		name: name === entry.address ? "" : name
	};
}
/**
* Parses structured e-mail addresses from an address field
*
* Example:
*
*    'Name <address@domain>'
*
* will be converted to
*
*     [{name: 'Name', address: 'address@domain'}]
*
* An entry that is not an address as a whole names no mailbox. It is returned with an empty
* address and its text as the name, and never as the part of it that looks like an address.
*
* @param str Address field
* @param options Optional options object
* @return An array of address objects
*/
function addressParser(str, options) {
	const list = new Parser((str || "").toString()).list();
	if (options?.flatten) return list.flatMap((entry) => entry.group ? entry.group.map(decodeName) : [decodeName(entry)]);
	return list.map((entry) => entry.group ? {
		name: decodeWords(entry.name),
		group: entry.group.map(decodeName)
	} : decodeName(entry));
}
// node_modules/.pnpm/postal-mime@4.3.0/node_modules/postal-mime/dist/esm/base64-encoder.js
function base64ArrayBuffer(arrayBuffer) {
	let base64 = "";
	const encodings = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
	const bytes = new Uint8Array(arrayBuffer);
	const byteLength = bytes.byteLength;
	const byteRemainder = byteLength % 3;
	const mainLength = byteLength - byteRemainder;
	let a, b, c, d;
	let chunk;
	for (let i = 0; i < mainLength; i = i + 3) {
		chunk = bytes[i] << 16 | bytes[i + 1] << 8 | bytes[i + 2];
		a = (chunk & 0xfc0000) >> 18;
		b = (chunk & 258048) >> 12;
		c = (chunk & 4032) >> 6;
		d = chunk & 63;
		base64 += encodings[a] + encodings[b] + encodings[c] + encodings[d];
	}
	if (byteRemainder === 1) {
		chunk = bytes[mainLength];
		a = (chunk & 252) >> 2;
		b = (chunk & 3) << 4;
		base64 += encodings[a] + encodings[b] + "==";
	} else if (byteRemainder === 2) {
		chunk = bytes[mainLength] << 8 | bytes[mainLength + 1];
		a = (chunk & 64512) >> 10;
		b = (chunk & 1008) >> 4;
		c = (chunk & 15) << 2;
		base64 += encodings[a] + encodings[b] + encodings[c] + "=";
	}
	return base64;
}
// node_modules/.pnpm/postal-mime@4.3.0/node_modules/postal-mime/dist/esm/otp-token.js
var MAX_FIELD_LENGTH = 8192;
var NUMBER = /-?(?:\d{1,12}\.\d{1,3}|\d{1,15})/y;
var STRING = /"((?:[\x20\x21\x23-\x5b\x5d-\x7e]|\\["\\])*)"/y;
var TOKEN = /[A-Za-z*][!#$%&'*+\-.^_`|~0-9A-Za-z:/]*/y;
var BYTE_SEQUENCE = /:[A-Za-z0-9+/=]*:/y;
var BOOLEAN = /\?[01]/y;
var DATE = /@-?\d{1,15}/y;
var DISPLAY_STRING = /%"((?:[\x20\x21\x23\x24\x26-\x7e]|%[0-9a-f]{2})*)"/y;
var KEY = /[a-z*][a-z0-9_\-.*]*/y;
var SPACES = / */y;
function match(cursor, re) {
	re.lastIndex = cursor.pos;
	const result = re.exec(cursor.input);
	if (result) cursor.pos = re.lastIndex;
	return result;
}
function parseString(cursor) {
	const result = match(cursor, STRING);
	return result && result[1].replace(/\\(["\\])/g, "$1");
}
function isDisplayString(cursor) {
	const result = match(cursor, DISPLAY_STRING);
	if (!result) return false;
	try {
		decodeURIComponent(result[1]);
		return true;
	} catch {
		return false;
	}
}
function parseBareItem(cursor) {
	const c = cursor.input.charAt(cursor.pos);
	switch (c) {
		case "\"": return parseString(cursor) ?? false;
		case ":": return !!match(cursor, BYTE_SEQUENCE);
		case "?": return !!match(cursor, BOOLEAN);
		case "@": return !!match(cursor, DATE);
		case "%": return isDisplayString(cursor);
	}
	return !!match(cursor, c === "-" || c >= "0" && c <= "9" ? NUMBER : TOKEN);
}
/**
* Parses a structured field item (RFC 9651 4.2 with field_type "item") whose bare item is a
* String. Returns the String and the String parameters, or null if the value does not parse
* or the bare item is of another type. A parameter of any other type is stored as true
* @internal
*/
function parseStringItem(value) {
	const cursor = {
		input: value,
		pos: 0
	};
	match(cursor, SPACES);
	const item = parseString(cursor);
	if (item === null) return null;
	const params = /* @__PURE__ */ new Map();
	while (cursor.input[cursor.pos] === ";") {
		cursor.pos++;
		match(cursor, SPACES);
		const key = match(cursor, KEY);
		if (!key) return null;
		let paramValue = true;
		if (cursor.input[cursor.pos] === "=") {
			cursor.pos++;
			paramValue = parseBareItem(cursor);
			if (paramValue === false) return null;
		}
		params.set(key[0], paramValue);
	}
	match(cursor, SPACES);
	return cursor.pos === cursor.input.length ? {
		value: item,
		params
	} : null;
}
/**
* Checks that the origin is the canonical ASCII serialization of a potentially trustworthy
* origin, as the draft requires: https, or http on a loopback host
* @internal
*/
function isOtpOrigin(origin) {
	let url;
	try {
		url = new URL(origin);
	} catch {
		return false;
	}
	if (url.origin !== origin || !/^([a-z0-9_-]+\.)*[a-z0-9_-]+$|^\[[0-9a-f:.]+\]$/.test(url.hostname)) return false;
	const isLoopback = /^(localhost|.+\.localhost|127(\.\d+){3}|\[::1\])$/.test(url.hostname);
	return url.protocol === "https:" || url.protocol === "http:" && isLoopback;
}
/**
* Returns the one-time passcode from the OTP-Token header of a message, following the
* receiver steps of the draft (section 3.2), or undefined if the message has no valid one.
* Only the header of the message itself counts, the draft has an OTP-Token in a MIME part
* ignored, and more than one OTP-Token header makes the message have none
* @internal
*/
function getOtp(headers) {
	let otpHeader;
	for (const header of headers) if (header.key === "otp-token") {
		if (otpHeader) return;
		otpHeader = header;
	}
	if (!otpHeader || otpHeader.value.length > MAX_FIELD_LENGTH) return;
	const parsed = parseStringItem(otpHeader.value);
	const origin = parsed?.params.get("origin");
	if (!parsed?.value || typeof origin !== "string" || !isOtpOrigin(origin)) return;
	return {
		code: parsed.value,
		origin
	};
}
// node_modules/.pnpm/postal-mime@4.3.0/node_modules/postal-mime/dist/esm/postal-mime.js
function isReadableStream(value) {
	return !!value && typeof value.getReader === "function";
}
function isBlob(value) {
	return value instanceof Blob || Object.prototype.toString.call(value) === "[object Blob]";
}
function isArrayBuffer(value) {
	const tag = Object.prototype.toString.call(value);
	return tag === "[object ArrayBuffer]" || tag === "[object SharedArrayBuffer]";
}
var ATTACHMENT_ENCODINGS = /* @__PURE__ */ new Set([
	"arraybuffer",
	"base64",
	"utf8"
]);
function parseAttachmentEncoding(value) {
	const encoding = String(value || "").replace(/[-_\s]/g, "").toLowerCase() || "arraybuffer";
	if (!ATTACHMENT_ENCODINGS.has(encoding)) throw createError("EINVALIDOPTION", `Unknown attachment encoding ${encoding}`);
	return encoding;
}
function renderEntry(textEntry, textType, convert) {
	if (textEntry.type === "subMessage") return textType === "html" ? formatHtmlHeader(textEntry.value) : formatTextHeader(textEntry.value);
	if (!convert) return textEntry.value;
	return textType === "html" ? textToHtml(textEntry.value) : htmlToText(textEntry.value);
}
var LINE_FEED = new Uint8Array([10]);
var MAX_NESTING_DEPTH = 256;
var MAX_HEADERS_SIZE = 2097152;
var MAX_PART_COUNT = 1e4;
var MAX_RFC822_NESTING_DEPTH = 10;
var MAX_FORWARDED_ADDRESSES = 1e4;
function countAddresses(addresses) {
	if (!addresses) return 0;
	let count = 0;
	for (const address of Array.isArray(addresses) ? addresses : [addresses]) count += 1 + (address.group ? address.group.length : 0);
	return count;
}
function parseLimitOption(value, defaultValue, name, min = 0) {
	if (value === void 0 || value === null) return defaultValue;
	if (typeof value !== "number" || !Number.isInteger(value) || value < min) throw createError("EINVALIDOPTION", `${name} must be a ${min ? "positive" : "non-negative"} integer`);
	return value;
}
function parseLimits(options) {
	return {
		maxNestingDepth: parseLimitOption(options.maxNestingDepth, MAX_NESTING_DEPTH, "maxNestingDepth"),
		maxHeadersSize: parseLimitOption(options.maxHeadersSize, MAX_HEADERS_SIZE, "maxHeadersSize"),
		maxPartCount: parseLimitOption(options.maxPartCount, MAX_PART_COUNT, "maxPartCount", 1),
		maxRfc822NestingDepth: parseLimitOption(options.maxRfc822NestingDepth, MAX_RFC822_NESTING_DEPTH, "maxRfc822NestingDepth"),
		maxForwardedAddresses: parseLimitOption(options.maxForwardedAddresses, MAX_FORWARDED_ADDRESSES, "maxForwardedAddresses")
	};
}
var PostalMime = class PostalMime {
	/**
	* Parses a raw email message
	*
	* @param buf Raw email message
	* @param options Parser options
	* @returns The parsed email
	*/
	static async parse(buf, options) {
		return new PostalMime(options).parse(buf);
	}
	constructor(options, parent) {
		this.options = options || {};
		this.rfc822NestingDepth = parent ? parent.rfc822NestingDepth + 1 : 0;
		this.limits = parent ? parent.limits : parseLimits(this.options);
		this.counters = parent ? parent.counters : {
			headerSize: 0,
			partCount: 0,
			forwardedAddresses: 0
		};
		this.root = this.currentNode = new MimeNode({ postalMime: this });
		this.boundaries = new BoundaryStack();
		this.textContent = {};
		this.textMap = /* @__PURE__ */ new Map();
		this.textTypes = /* @__PURE__ */ new Set();
		this.attachments = [];
		this.forceRfc822Attachments = false;
		this.attachmentEncoding = parseAttachmentEncoding(this.options.attachmentEncoding);
		this.started = false;
	}
	/** @internal */
	async finalize() {
		await this.root.finalize();
	}
	/** @internal */
	async processLine(line, lineBreak, isFinal) {
		const match = this.boundaries.match(line);
		if (match) {
			if (match.isTerminator) {
				await match.node.finalize(true);
				this.currentNode = match.node.parentNode || this.root;
			} else {
				await match.node.finalizeChildNodes(true);
				this.currentNode = new MimeNode({
					postalMime: this,
					parentNode: match.node,
					parentMultipartType: match.node.contentType.multipart
				});
			}
			if (isFinal) return this.finalize();
			return;
		}
		if (this.currentNode.feed(line, lineBreak)) return this.processLine(line, lineBreak, isFinal);
		if (isFinal) return this.finalize();
	}
	/** @internal */
	readLine() {
		let startPos = this.readPos;
		let endPos = this.readPos;
		while (this.readPos < this.av.length) {
			const c = this.av[this.readPos++];
			if (c !== 13 && c !== 10) endPos = this.readPos;
			if (c === 10) return {
				bytes: new Uint8Array(this.buf, startPos, endPos - startPos),
				lineBreak: this.av.subarray(endPos, this.readPos),
				done: this.readPos >= this.av.length
			};
		}
		return {
			bytes: new Uint8Array(this.buf, startPos, endPos - startPos),
			lineBreak: LINE_FEED,
			done: this.readPos >= this.av.length
		};
	}
	/** @internal */
	addTextEntry(selector, textType, item) {
		let textEntry = this.textMap.get(selector);
		if (!textEntry) {
			textEntry = {};
			this.textMap.set(selector, textEntry);
		}
		const entries = textEntry[textType] || [];
		textEntry[textType] = entries;
		entries.push(item);
		this.textTypes.add(textType);
	}
	/** @internal */
	async collectNode(node, alternative, related) {
		if (!node.contentType.multipart) {
			const inlineRfc822 = this.isInlineMessageRfc822(node);
			const rfc822DepthExceeded = inlineRfc822 && this.rfc822NestingDepth >= this.limits.maxRfc822NestingDepth;
			if (inlineRfc822 && !rfc822DepthExceeded) await this.collectSubMessage(node);
			else if (this.isInlineTextNode(node)) {
				const textType = node.contentType.parsed.value === "text/html" ? "html" : "plain";
				this.addTextEntry(alternative || node, textType, {
					type: "text",
					value: node.getTextContent()
				});
			} else if (node.content) this.collectAttachment(node, node.content, related, rfc822DepthExceeded);
		} else if (node.contentType.multipart === "alternative") alternative = node;
		else if (node.contentType.multipart === "related") related = true;
		for (let childNode of node.childNodes) await this.collectNode(childNode, alternative, related);
	}
	/** @internal */
	async collectSubMessage(node) {
		const subParser = new PostalMime({ attachmentEncoding: "arraybuffer" }, this);
		const subMessage = await subParser.parse(node.content || /* @__PURE__ */ new ArrayBuffer(0));
		this.counters.forwardedAddresses += countAddresses(subMessage.from) + countAddresses(subMessage.to) + countAddresses(subMessage.cc) + countAddresses(subMessage.bcc);
		if (this.counters.forwardedAddresses > this.limits.maxForwardedAddresses) throw createError("EMAXFORWARDEDADDRESSES", `Maximum forwarded address count of ${this.limits.maxForwardedAddresses} addresses exceeded`);
		const hasPlain = subParser.textTypes.has("plain");
		const hasHtml = subParser.textTypes.has("html");
		if (hasPlain || !hasHtml) this.addTextEntry(node, "plain", {
			type: "subMessage",
			value: subMessage
		});
		if (hasHtml) this.addTextEntry(node, "html", {
			type: "subMessage",
			value: subMessage
		});
		subParser.textMap.forEach((subTextEntry, subTextNode) => {
			this.textMap.set(subTextNode, subTextEntry);
		});
		for (let attachment of subMessage.attachments) this.attachments.push(attachment);
	}
	/** @internal */
	collectAttachment(node, content, related, rfc822DepthExceeded) {
		const filename = node.contentDisposition.parsed.params.filename || node.contentType.parsed.params.name || null;
		const attachment = {
			filename: filename ? decodeWords(foldLineBreaks(filename)) : null,
			mimeType: node.contentType.parsed.value,
			disposition: node.contentDisposition.parsed.value || null
		};
		if (related && node.contentId && !rfc822DepthExceeded) attachment.related = true;
		if (rfc822DepthExceeded) attachment.rfc822DepthExceeded = true;
		if (node.contentDescription) attachment.description = decodeWords(node.contentDescription);
		if (node.contentId) attachment.contentId = node.contentId;
		switch (node.contentType.parsed.value) {
			case "text/calendar":
			case "application/ics": {
				if (node.contentType.parsed.params.method) attachment.method = node.contentType.parsed.params.method.toString().toUpperCase().trim();
				const decodedText = node.getTextContent();
				let end = decodedText.length;
				while (end > 0 && decodedText.charCodeAt(end - 1) === 10) end--;
				attachment.content = textEncoder.encode(decodedText.slice(0, end) + "\n");
				break;
			}
			default: attachment.content = content;
		}
		this.attachments.push(attachment);
	}
	/** @internal */
	renderTextContent() {
		const textContent = {};
		this.textMap.forEach((mapEntry) => {
			this.textTypes.forEach((textType) => {
				const output = textContent[textType] || [];
				textContent[textType] = output;
				const ownEntries = mapEntry[textType];
				const entries = ownEntries || mapEntry[textType === "html" ? "plain" : "html"] || [];
				for (const textEntry of entries) output.push(renderEntry(textEntry, textType, !ownEntries));
			});
		});
		Object.keys(textContent).forEach((textType) => {
			this.textContent[textType] = textContent[textType].join("\n");
		});
	}
	/** @internal */
	isInlineTextNode(node) {
		if (node.contentDisposition.parsed.value === "attachment") return false;
		switch (node.contentType.parsed.value) {
			case "text/html":
			case "text/plain": return true;
			default: return false;
		}
	}
	/** @internal */
	isInlineMessageRfc822(node) {
		if (this.forceRfc822Attachments || node.contentType.parsed.value !== "message/rfc822") return false;
		const encoding = node.contentTransferEncoding.encoding;
		if (encoding === "base64" || encoding === "quoted-printable") return false;
		return (node.contentDisposition.parsed.value || (this.options.rfc822Attachments ? "attachment" : "inline")) === "inline";
	}
	/** @internal */
	hasReportParts() {
		let found = false;
		let walk = (node) => {
			if (!node.contentType.multipart) {
				if (["message/delivery-status", "message/feedback-report"].includes(node.contentType.parsed.value)) found = true;
			}
			for (let childNode of node.childNodes) walk(childNode);
		};
		walk(this.root);
		return found;
	}
	/** @internal */
	async resolveStream(stream) {
		let chunkLen = 0;
		let chunks = [];
		const reader = stream.getReader();
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			if (!ArrayBuffer.isView(value)) {
				const error = createError("EINVALIDINPUT", "Stream chunks must be Uint8Array values");
				reader.cancel(error).catch(() => {});
				throw error;
			}
			chunks.push(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
			chunkLen += value.byteLength;
		}
		const result = new Uint8Array(chunkLen);
		let chunkPointer = 0;
		for (let chunk of chunks) {
			result.set(chunk, chunkPointer);
			chunkPointer += chunk.length;
		}
		return result;
	}
	/** @internal */
	async resolveInput(buf) {
		let input = buf;
		if (isReadableStream(input)) input = await this.resolveStream(input);
		input = input || /* @__PURE__ */ new ArrayBuffer(0);
		if (typeof input === "string") input = textEncoder.encode(input);
		if (isBlob(input)) input = await blobToArrayBuffer(input);
		if (ArrayBuffer.isView(input)) return input.buffer.slice(input.byteOffset, input.byteOffset + input.byteLength);
		if (!isArrayBuffer(input)) throw createError("EINVALIDINPUT", "Unsupported email input type");
		return input;
	}
	/** @internal */
	buildMessage() {
		const headers = this.root.headers;
		const message = { headers: headers.map((entry) => ({
			key: entry.key,
			originalKey: entry.originalKey,
			value: entry.value
		})) };
		for (const key of ["from", "sender"]) {
			const addressHeader = headers.find((line) => line.key === key);
			if (addressHeader && addressHeader.value) {
				const addresses = addressParser(addressHeader.value);
				if (addresses && addresses.length) message[key] = addresses[0];
			}
		}
		for (const [key, camelKey] of [["delivered-to", "deliveredTo"], ["return-path", "returnPath"]]) {
			const addressHeader = headers.find((line) => line.key === key);
			if (addressHeader && addressHeader.value) {
				const addresses = addressParser(addressHeader.value);
				if (addresses && addresses.length && addresses[0].address) message[camelKey] = addresses[0].address;
			}
		}
		for (const [key, camelKey] of [
			["to", "to"],
			["cc", "cc"],
			["bcc", "bcc"],
			["reply-to", "replyTo"]
		]) {
			const addresses = [];
			for (const entry of headers) if (entry.key === key && entry.value) for (const address of addressParser(entry.value)) addresses.push(address);
			if (addresses.length) message[camelKey] = addresses;
		}
		for (const [key, camelKey] of [
			["subject", "subject"],
			["message-id", "messageId"],
			["in-reply-to", "inReplyTo"],
			["references", "references"]
		]) {
			const header = headers.find((line) => line.key === key);
			if (header && header.value) message[camelKey] = decodeWords(header.value);
		}
		let dateHeader = headers.find((line) => line.key === "date");
		if (dateHeader) {
			let date = new Date(dateHeader.value);
			message.date = date.toString() === "Invalid Date" ? dateHeader.value : date.toISOString();
		}
		const otp = getOtp(headers);
		if (otp) message.otp = otp;
		if (this.textContent.html) message.html = this.textContent.html;
		if (this.textContent.plain) message.text = this.textContent.plain;
		message.attachments = this.attachments;
		message.headerLines = this.root.rawHeaderLines.slice();
		return message;
	}
	/** @internal */
	encodeAttachments() {
		switch (this.attachmentEncoding) {
			case "base64":
				for (let attachment of this.attachments) if (attachment.content && typeof attachment.content !== "string") {
					attachment.content = base64ArrayBuffer(attachment.content);
					attachment.encoding = "base64";
				}
				break;
			case "utf8": {
				let attachmentDecoder = new TextDecoder("utf8");
				for (let attachment of this.attachments) if (attachment.content && typeof attachment.content !== "string") {
					attachment.content = attachmentDecoder.decode(attachment.content);
					attachment.encoding = "utf8";
				}
				break;
			}
		}
	}
	/**
	* Parses a raw email message. A parser instance can be used once
	*
	* @param buf Raw email message
	* @returns The parsed email
	*/
	async parse(buf) {
		if (this.started) throw createError("EPARSERREUSED", "Can not reuse parser, create a new PostalMime object");
		this.started = true;
		this.buf = await this.resolveInput(buf);
		this.av = new Uint8Array(this.buf);
		this.readPos = 0;
		while (this.readPos < this.av.length) {
			const line = this.readLine();
			await this.processLine(line.bytes, line.lineBreak, line.done);
		}
		this.forceRfc822Attachments = Boolean(this.options.forceRfc822Attachments) || this.hasReportParts();
		await this.collectNode(this.root, false, false);
		if (this.rfc822NestingDepth === 0) this.renderTextContent();
		const message = this.buildMessage();
		this.encodeAttachments();
		return message;
	}
};
// proposals/bank-mail/worker/mail-text.ts
var ENTITIES = {
	nbsp: " ",
	amp: "&",
	lt: "<",
	gt: ">",
	quot: "\"",
	apos: "'"
};
function decode(text) {
	return text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, name) => {
		if (!name.startsWith("#")) return ENTITIES[name.toLowerCase()] ?? entity;
		const code = /^#x/i.test(name) ? Number.parseInt(name.slice(2), 16) : Number(name.slice(1));
		return code > 0 && code <= 1114111 ? String.fromCodePoint(code) : " ";
	});
}
function fromHtml(html) {
	return decode(html.replace(/<!--[\s\S]*?-->/g, "").replace(/<(style|script|head|title)\b[\s\S]*?<\/\1\s*>/gi, "").replace(/\s+/g, " ").replace(/<(br|\/?(?:p|div|tr|td|th|li|table|h[1-6]))\b[^>]*>/gi, "\n").replace(/<[^>]*>/g, ""));
}
function linesOf({ html, text }) {
	return (html ? fromHtml(html) : text ?? "").split(/\r?\n/).map((line) => line.replace(/[\s\u00a0]+/g, " ").trim()).filter((line) => line !== "" && line !== ":");
}
function fieldOf(lines, labels) {
	for (const label of labels) {
		const wanted = label.toLowerCase();
		for (const [index, line] of lines.entries()) {
			const [name = "", ...rest] = line.split(":");
			if (name.trim().toLowerCase() !== wanted) continue;
			const value = rest.join(":").trim() || lines[index + 1]?.replace(/^:\s*/, "");
			if (value) return value;
		}
	}
	return null;
}
// proposals/bank-mail/worker/values.ts
var MONTHS = [
	"jan",
	"feb",
	"mar",
	"apr",
	"mei|may",
	"jun",
	"jul",
	"agu|aug",
	"sep",
	"okt|oct",
	"nov",
	"des|dec"
].map((names) => new RegExp(`^(${names})`, "i"));
var OFFSETS = {
	WIB: "+07:00",
	WITA: "+08:00",
	WIT: "+09:00"
};
function readRupiah(text) {
	const found = text.match(/^(?:rp|idr)\.?\s*(\d[\d.,]*)/i)?.[1]?.replace(/[.,]+$/, "");
	if (!found) return null;
	const whole = found.replace(/[.,]\d{1,2}$/, "").replace(/[.,]/g, "");
	const amount = Number(whole);
	return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}
function monthNumber(text) {
	const number = Number(text);
	return Number.isNaN(number) ? MONTHS.findIndex((month) => month.test(text)) + 1 : number;
}
function readDay(text) {
	const iso = text.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
	const local = text.match(/\b(\d{1,2})[\s/.-]+([a-z]{3,9}|\d{1,2})[\s/.,-]+(\d{4})\b/i);
	const [year, month, day] = iso ? [
		iso[1],
		iso[2],
		iso[3]
	] : [
		local?.[3],
		local?.[2],
		local?.[1]
	];
	if (!year || !month || !day) return null;
	const key = [
		year,
		String(monthNumber(month)).padStart(2, "0"),
		day.padStart(2, "0")
	];
	const date = /* @__PURE__ */ new Date(`${key.join("-")}T00:00:00Z`);
	return date.toString() !== "Invalid Date" && date.getUTCDate() === Number(day) ? key.join("-") : null;
}
function readMoment(text) {
	const day = readDay(text);
	const time = text.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)(?:[:.]([0-5]\d))?(?!\d|[.,]\d)/);
	if (!day || !time) return null;
	const zone = text.match(/\b(WIB|WITA|WIT)\b/)?.[1] ?? "WIB";
	const clock = [
		time[1]?.padStart(2, "0"),
		time[2],
		time[3] ?? "00"
	].join(":");
	return (/* @__PURE__ */ new Date(`${day}T${clock}${OFFSETS[zone]}`)).toISOString();
}
// proposals/bank-mail/worker/read-mail.ts
var LABELS = {
	amount: [
		"Total Bayar",
		"Total Pembayaran",
		"Total Transaksi",
		"Total Payment",
		"Total",
		"Nominal Transaksi",
		"Nominal Transfer",
		"Nominal",
		"Transaction Amount",
		"Transfer Amount",
		"Jumlah",
		"Sejumlah",
		"Amount"
	],
	payee: [
		"Merchant / ATM",
		"Nama Merchant",
		"Merchant Name",
		"Merchant",
		"Pembayaran Ke",
		"Payment To",
		"Nama Penerima",
		"Beneficiary Name",
		"Penerima",
		"Nama Perusahaan",
		"Company/Product Name"
	],
	payer: [
		"Nama Pengirim",
		"Sender Name",
		"Pengirim",
		"Dari",
		"From"
	],
	moment: [
		"Tanggal & Waktu",
		"Tanggal Transaksi",
		"Transaction Date",
		"Waktu Transaksi",
		"Pada Tanggal",
		"Tanggal",
		"Date"
	],
	time: [
		"Jam",
		"Waktu",
		"Time"
	],
	status: [
		"Status Transaksi",
		"Transaction Status",
		"Status"
	],
	kind: [
		"Jenis Transaksi",
		"Transaction Type",
		"Jenis Transfer",
		"Transfer Type"
	]
};
var CODE = /\b(otp|kode (?:verifikasi|otentikasi|otorisasi|rahasia|akses)|verification code|one[- ]time)\b\D{0,60}\b\d{4,8}\b/i;
var DONE = /\b(berhasil|sukses|successful|success|completed)\b/i;
var FAILED = /\b(gagal|failed|ditolak|declined|dibatalkan|cancelled|tertunda|pending|diproses|tidak berhasil|belum berhasil|unsuccessful)\b/i;
var INCOMING = /\b(dana masuk|uang masuk|transfer masuk|incoming|menerima (?:dana|transfer|uang)|received)\b/i;
var CASH = /\b(tarik tunai|penarikan tunai|cash withdrawal)\b/i;
function isDone(lines) {
	const said = fieldOf(lines, LABELS.status) ?? lines.join(" ");
	return DONE.test(said) && !FAILED.test(said);
}
function readMail(mail) {
	const lines = [mail.subject ?? "", ...linesOf(mail)];
	const everything = lines.join(" ");
	if (CODE.test(everything)) return "code";
	const stated = fieldOf(lines, LABELS.amount);
	if (!stated) return /\b(?:rp|idr)\.?\s*\d/i.test(everything) ? "unread" : "other";
	if (fieldOf(lines, LABELS.status) && !isDone(lines)) return "other";
	const amount = readRupiah(stated);
	const kind = fieldOf(lines, LABELS.kind) ?? "";
	if (!amount || !(isDone(lines) || kind)) return "unread";
	const direction = INCOMING.test(`${mail.subject ?? ""} ${kind}`) ? "in" : "out";
	const day = fieldOf(lines, LABELS.moment) ?? "";
	const moment = readMoment(day) ?? readMoment(`${day} ${fieldOf(lines, LABELS.time)}`);
	const isCash = direction === "out" && CASH.test(`${mail.subject ?? ""} ${kind}`);
	return {
		direction,
		amount,
		merchant: (fieldOf(lines, direction === "in" ? LABELS.payer : LABELS.payee) ?? (kind || null))?.slice(0, 80) ?? null,
		isCash,
		occurredAt: moment ?? new Date(mail.date ?? Date.now()).toISOString()
	};
}
// proposals/bank-mail/worker/sender.ts
var RECEIVER = "mx.cloudflare.net";
var GOOGLE_CONFIRMATION = "forwarding-noreply@google.com";
function valuesOf({ headers }, name) {
	return headers.filter(({ key }) => key === name).map(({ value }) => value);
}
function withoutQuotedText(value) {
	let text = value.replace(/\\./g, "").replace(/"[^"]*"/g, "");
	while (/\([^()]*\)/.test(text)) text = text.replace(/\([^()]*\)/g, "");
	return text;
}
function isGenuine(mail) {
	const [newest] = valuesOf(mail, "authentication-results");
	if (!newest || valuesOf(mail, "from").length !== 1) return false;
	const [receiver, ...results] = withoutQuotedText(newest).split(";").map((part) => part.trim().toLowerCase());
	const verdicts = results.filter((result) => /^dmarc\s*=/.test(result));
	return receiver === RECEIVER && verdicts.length === 1 && /^dmarc\s*=\s*pass(\s|$)/.test(verdicts[0] ?? "");
}
function senderOf(mail) {
	return isGenuine(mail) ? mail.from?.address?.trim().toLowerCase() ?? null : null;
}
function bankOf(mail, banks) {
	const domain = senderOf(mail)?.split("@").at(-1);
	return domain && Object.hasOwn(banks, domain) ? banks[domain] ?? null : null;
}
function isForwardingConfirmation(mail) {
	return senderOf(mail) === GOOGLE_CONFIRMATION;
}
// proposals/bank-mail/worker/receive.ts
var LARGEST_MAIL = 1e6;
var TRIES = 3;
async function hash(text) {
	const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
	return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
async function save(env, mail) {
	for (let attempt = 1; attempt <= TRIES; attempt += 1) {
		const answer = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/record_bank_mail`, {
			method: "POST",
			headers: {
				apikey: env.SUPABASE_KEY,
				"Content-Type": "application/json"
			},
			body: JSON.stringify({
				p_key: env.MAIL_KEY,
				p_mail: mail
			})
		}).catch(() => null);
		if (answer?.ok) return;
		if (answer && answer.status < 500) break;
	}
	throw new Error("mail_not_saved");
}
async function receive(message, env) {
	if (message.rawSize > LARGEST_MAIL) return;
	const mail = await PostalMime.parse(message.raw);
	if (isForwardingConfirmation(mail)) {
		await message.forward(env.CONFIRM_TO);
		return;
	}
	const bank = bankOf(mail, JSON.parse(env.BANKS));
	const mailbox = mail.to?.length === 1 ? mail.to[0]?.address?.toLowerCase() : null;
	if (!bank || !mailbox || !mail.messageId) return;
	const reading = readMail(mail);
	if (reading === "code" || reading === "other") return;
	await save(env, {
		bank,
		mailbox: await hash(mailbox),
		message: await hash(mail.messageId),
		...reading === "unread" ? { unread: true } : {
			direction: reading.direction,
			amount: reading.amount,
			merchant: reading.merchant,
			is_cash: reading.isCash,
			occurred_at: reading.occurredAt
		}
	});
}
// proposals/bank-mail/worker/index.ts
var worker_default = { email: receive };
export { worker_default as default };
