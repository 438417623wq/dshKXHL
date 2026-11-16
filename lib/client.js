window.__ModuleLoader__.load({
  id: "dsh-remote-link",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.js
var index_exports = {};
__export(index_exports, {
  RemoteLinkIcon: () => RemoteLinkIcon,
  RemoteLinkPanel: () => RemoteLinkPanel,
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(index_exports);
var React = __toESM(require("react"), 1);

// node_modules/qrcode-generator/dist/qrcode.mjs
var qrcode = function(typeNumber, errorCorrectionLevel) {
  const PAD0 = 236;
  const PAD1 = 17;
  let _typeNumber = typeNumber;
  const _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
  let _modules = null;
  let _moduleCount = 0;
  let _dataCache = null;
  const _dataList = [];
  const _this = {};
  const makeImpl = function(test, maskPattern) {
    _moduleCount = _typeNumber * 4 + 17;
    _modules = (function(moduleCount) {
      const modules = new Array(moduleCount);
      for (let row = 0; row < moduleCount; row += 1) {
        modules[row] = new Array(moduleCount);
        for (let col = 0; col < moduleCount; col += 1) {
          modules[row][col] = null;
        }
      }
      return modules;
    })(_moduleCount);
    setupPositionProbePattern(0, 0);
    setupPositionProbePattern(_moduleCount - 7, 0);
    setupPositionProbePattern(0, _moduleCount - 7);
    setupPositionAdjustPattern();
    setupTimingPattern();
    setupTypeInfo(test, maskPattern);
    if (_typeNumber >= 7) {
      setupTypeNumber(test);
    }
    if (_dataCache == null) {
      _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
    }
    mapData(_dataCache, maskPattern);
  };
  const setupPositionProbePattern = function(row, col) {
    for (let r = -1; r <= 7; r += 1) {
      if (row + r <= -1 || _moduleCount <= row + r) continue;
      for (let c = -1; c <= 7; c += 1) {
        if (col + c <= -1 || _moduleCount <= col + c) continue;
        if (0 <= r && r <= 6 && (c == 0 || c == 6) || 0 <= c && c <= 6 && (r == 0 || r == 6) || 2 <= r && r <= 4 && 2 <= c && c <= 4) {
          _modules[row + r][col + c] = true;
        } else {
          _modules[row + r][col + c] = false;
        }
      }
    }
  };
  const getBestMaskPattern = function() {
    let minLostPoint = 0;
    let pattern = 0;
    for (let i = 0; i < 8; i += 1) {
      makeImpl(true, i);
      const lostPoint = QRUtil.getLostPoint(_this);
      if (i == 0 || minLostPoint > lostPoint) {
        minLostPoint = lostPoint;
        pattern = i;
      }
    }
    return pattern;
  };
  const setupTimingPattern = function() {
    for (let r = 8; r < _moduleCount - 8; r += 1) {
      if (_modules[r][6] != null) {
        continue;
      }
      _modules[r][6] = r % 2 == 0;
    }
    for (let c = 8; c < _moduleCount - 8; c += 1) {
      if (_modules[6][c] != null) {
        continue;
      }
      _modules[6][c] = c % 2 == 0;
    }
  };
  const setupPositionAdjustPattern = function() {
    const pos = QRUtil.getPatternPosition(_typeNumber);
    for (let i = 0; i < pos.length; i += 1) {
      for (let j = 0; j < pos.length; j += 1) {
        const row = pos[i];
        const col = pos[j];
        if (_modules[row][col] != null) {
          continue;
        }
        for (let r = -2; r <= 2; r += 1) {
          for (let c = -2; c <= 2; c += 1) {
            if (r == -2 || r == 2 || c == -2 || c == 2 || r == 0 && c == 0) {
              _modules[row + r][col + c] = true;
            } else {
              _modules[row + r][col + c] = false;
            }
          }
        }
      }
    }
  };
  const setupTypeNumber = function(test) {
    const bits = QRUtil.getBCHTypeNumber(_typeNumber);
    for (let i = 0; i < 18; i += 1) {
      const mod = !test && (bits >> i & 1) == 1;
      _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
    }
    for (let i = 0; i < 18; i += 1) {
      const mod = !test && (bits >> i & 1) == 1;
      _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
    }
  };
  const setupTypeInfo = function(test, maskPattern) {
    const data = _errorCorrectionLevel << 3 | maskPattern;
    const bits = QRUtil.getBCHTypeInfo(data);
    for (let i = 0; i < 15; i += 1) {
      const mod = !test && (bits >> i & 1) == 1;
      if (i < 6) {
        _modules[i][8] = mod;
      } else if (i < 8) {
        _modules[i + 1][8] = mod;
      } else {
        _modules[_moduleCount - 15 + i][8] = mod;
      }
    }
    for (let i = 0; i < 15; i += 1) {
      const mod = !test && (bits >> i & 1) == 1;
      if (i < 8) {
        _modules[8][_moduleCount - i - 1] = mod;
      } else if (i < 9) {
        _modules[8][15 - i - 1 + 1] = mod;
      } else {
        _modules[8][15 - i - 1] = mod;
      }
    }
    _modules[_moduleCount - 8][8] = !test;
  };
  const mapData = function(data, maskPattern) {
    let inc = -1;
    let row = _moduleCount - 1;
    let bitIndex = 7;
    let byteIndex = 0;
    const maskFunc = QRUtil.getMaskFunction(maskPattern);
    for (let col = _moduleCount - 1; col > 0; col -= 2) {
      if (col == 6) col -= 1;
      while (true) {
        for (let c = 0; c < 2; c += 1) {
          if (_modules[row][col - c] == null) {
            let dark = false;
            if (byteIndex < data.length) {
              dark = (data[byteIndex] >>> bitIndex & 1) == 1;
            }
            const mask = maskFunc(row, col - c);
            if (mask) {
              dark = !dark;
            }
            _modules[row][col - c] = dark;
            bitIndex -= 1;
            if (bitIndex == -1) {
              byteIndex += 1;
              bitIndex = 7;
            }
          }
        }
        row += inc;
        if (row < 0 || _moduleCount <= row) {
          row -= inc;
          inc = -inc;
          break;
        }
      }
    }
  };
  const createBytes = function(buffer, rsBlocks) {
    let offset = 0;
    let maxDcCount = 0;
    let maxEcCount = 0;
    const dcdata = new Array(rsBlocks.length);
    const ecdata = new Array(rsBlocks.length);
    for (let r = 0; r < rsBlocks.length; r += 1) {
      const dcCount = rsBlocks[r].dataCount;
      const ecCount = rsBlocks[r].totalCount - dcCount;
      maxDcCount = Math.max(maxDcCount, dcCount);
      maxEcCount = Math.max(maxEcCount, ecCount);
      dcdata[r] = new Array(dcCount);
      for (let i = 0; i < dcdata[r].length; i += 1) {
        dcdata[r][i] = 255 & buffer.getBuffer()[i + offset];
      }
      offset += dcCount;
      const rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
      const rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);
      const modPoly = rawPoly.mod(rsPoly);
      ecdata[r] = new Array(rsPoly.getLength() - 1);
      for (let i = 0; i < ecdata[r].length; i += 1) {
        const modIndex = i + modPoly.getLength() - ecdata[r].length;
        ecdata[r][i] = modIndex >= 0 ? modPoly.getAt(modIndex) : 0;
      }
    }
    let totalCodeCount = 0;
    for (let i = 0; i < rsBlocks.length; i += 1) {
      totalCodeCount += rsBlocks[i].totalCount;
    }
    const data = new Array(totalCodeCount);
    let index = 0;
    for (let i = 0; i < maxDcCount; i += 1) {
      for (let r = 0; r < rsBlocks.length; r += 1) {
        if (i < dcdata[r].length) {
          data[index] = dcdata[r][i];
          index += 1;
        }
      }
    }
    for (let i = 0; i < maxEcCount; i += 1) {
      for (let r = 0; r < rsBlocks.length; r += 1) {
        if (i < ecdata[r].length) {
          data[index] = ecdata[r][i];
          index += 1;
        }
      }
    }
    return data;
  };
  const createData = function(typeNumber2, errorCorrectionLevel2, dataList) {
    const rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, errorCorrectionLevel2);
    const buffer = qrBitBuffer();
    for (let i = 0; i < dataList.length; i += 1) {
      const data = dataList[i];
      buffer.put(data.getMode(), 4);
      buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
      data.write(buffer);
    }
    let totalDataCount = 0;
    for (let i = 0; i < rsBlocks.length; i += 1) {
      totalDataCount += rsBlocks[i].dataCount;
    }
    if (buffer.getLengthInBits() > totalDataCount * 8) {
      throw "code length overflow. (" + buffer.getLengthInBits() + ">" + totalDataCount * 8 + ")";
    }
    if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
      buffer.put(0, 4);
    }
    while (buffer.getLengthInBits() % 8 != 0) {
      buffer.putBit(false);
    }
    while (true) {
      if (buffer.getLengthInBits() >= totalDataCount * 8) {
        break;
      }
      buffer.put(PAD0, 8);
      if (buffer.getLengthInBits() >= totalDataCount * 8) {
        break;
      }
      buffer.put(PAD1, 8);
    }
    return createBytes(buffer, rsBlocks);
  };
  _this.addData = function(data, mode) {
    mode = mode || "Byte";
    let newData = null;
    switch (mode) {
      case "Numeric":
        newData = qrNumber(data);
        break;
      case "Alphanumeric":
        newData = qrAlphaNum(data);
        break;
      case "Byte":
        newData = qr8BitByte(data);
        break;
      case "Kanji":
        newData = qrKanji(data);
        break;
      default:
        throw "mode:" + mode;
    }
    _dataList.push(newData);
    _dataCache = null;
  };
  _this.isDark = function(row, col) {
    if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
      throw row + "," + col;
    }
    return _modules[row][col];
  };
  _this.getModuleCount = function() {
    return _moduleCount;
  };
  _this.make = function() {
    if (_typeNumber < 1) {
      let typeNumber2 = 1;
      for (; typeNumber2 < 40; typeNumber2++) {
        const rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, _errorCorrectionLevel);
        const buffer = qrBitBuffer();
        for (let i = 0; i < _dataList.length; i++) {
          const data = _dataList[i];
          buffer.put(data.getMode(), 4);
          buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
          data.write(buffer);
        }
        let totalDataCount = 0;
        for (let i = 0; i < rsBlocks.length; i++) {
          totalDataCount += rsBlocks[i].dataCount;
        }
        if (buffer.getLengthInBits() <= totalDataCount * 8) {
          break;
        }
      }
      _typeNumber = typeNumber2;
    }
    makeImpl(false, getBestMaskPattern());
  };
  _this.createTableTag = function(cellSize, margin) {
    cellSize = cellSize || 2;
    margin = typeof margin == "undefined" ? cellSize * 4 : margin;
    let qrHtml = "";
    qrHtml += '<table style="';
    qrHtml += " border-width: 0px; border-style: none;";
    qrHtml += " border-collapse: collapse;";
    qrHtml += " padding: 0px; margin: " + margin + "px;";
    qrHtml += '">';
    qrHtml += "<tbody>";
    for (let r = 0; r < _this.getModuleCount(); r += 1) {
      qrHtml += "<tr>";
      for (let c = 0; c < _this.getModuleCount(); c += 1) {
        qrHtml += '<td style="';
        qrHtml += " border-width: 0px; border-style: none;";
        qrHtml += " border-collapse: collapse;";
        qrHtml += " padding: 0px; margin: 0px;";
        qrHtml += " width: " + cellSize + "px;";
        qrHtml += " height: " + cellSize + "px;";
        qrHtml += " background-color: ";
        qrHtml += _this.isDark(r, c) ? "#000000" : "#ffffff";
        qrHtml += ";";
        qrHtml += '"/>';
      }
      qrHtml += "</tr>";
    }
    qrHtml += "</tbody>";
    qrHtml += "</table>";
    return qrHtml;
  };
  _this.createSvgTag = function(cellSize, margin, alt, title) {
    let opts = {};
    if (typeof arguments[0] == "object") {
      opts = arguments[0];
      cellSize = opts.cellSize;
      margin = opts.margin;
      alt = opts.alt;
      title = opts.title;
    }
    cellSize = cellSize || 2;
    margin = typeof margin == "undefined" ? cellSize * 4 : margin;
    alt = typeof alt === "string" ? { text: alt } : alt || {};
    alt.text = alt.text || null;
    alt.id = alt.text ? alt.id || "qrcode-description" : null;
    title = typeof title === "string" ? { text: title } : title || {};
    title.text = title.text || null;
    title.id = title.text ? title.id || "qrcode-title" : null;
    const size = _this.getModuleCount() * cellSize + margin * 2;
    let c, mc, r, mr, qrSvg = "", rect;
    rect = "l" + cellSize + ",0 0," + cellSize + " -" + cellSize + ",0 0,-" + cellSize + "z ";
    qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
    qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : "";
    qrSvg += ' viewBox="0 0 ' + size + " " + size + '" ';
    qrSvg += ' preserveAspectRatio="xMinYMin meet"';
    qrSvg += title.text || alt.text ? ' role="img" aria-labelledby="' + escapeXml([title.id, alt.id].join(" ").trim()) + '"' : "";
    qrSvg += ">";
    qrSvg += title.text ? '<title id="' + escapeXml(title.id) + '">' + escapeXml(title.text) + "</title>" : "";
    qrSvg += alt.text ? '<description id="' + escapeXml(alt.id) + '">' + escapeXml(alt.text) + "</description>" : "";
    qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
    qrSvg += '<path d="';
    for (r = 0; r < _this.getModuleCount(); r += 1) {
      mr = r * cellSize + margin;
      for (c = 0; c < _this.getModuleCount(); c += 1) {
        if (_this.isDark(r, c)) {
          mc = c * cellSize + margin;
          qrSvg += "M" + mc + "," + mr + rect;
        }
      }
    }
    qrSvg += '" stroke="transparent" fill="black"/>';
    qrSvg += "</svg>";
    return qrSvg;
  };
  _this.createDataURL = function(cellSize, margin) {
    cellSize = cellSize || 2;
    margin = typeof margin == "undefined" ? cellSize * 4 : margin;
    const size = _this.getModuleCount() * cellSize + margin * 2;
    const min = margin;
    const max = size - margin;
    return createDataURL(size, size, function(x, y) {
      if (min <= x && x < max && min <= y && y < max) {
        const c = Math.floor((x - min) / cellSize);
        const r = Math.floor((y - min) / cellSize);
        return _this.isDark(r, c) ? 0 : 1;
      } else {
        return 1;
      }
    });
  };
  _this.createImgTag = function(cellSize, margin, alt) {
    cellSize = cellSize || 2;
    margin = typeof margin == "undefined" ? cellSize * 4 : margin;
    const size = _this.getModuleCount() * cellSize + margin * 2;
    let img = "";
    img += "<img";
    img += ' src="';
    img += _this.createDataURL(cellSize, margin);
    img += '"';
    img += ' width="';
    img += size;
    img += '"';
    img += ' height="';
    img += size;
    img += '"';
    if (alt) {
      img += ' alt="';
      img += escapeXml(alt);
      img += '"';
    }
    img += "/>";
    return img;
  };
  const escapeXml = function(s) {
    let escaped = "";
    for (let i = 0; i < s.length; i += 1) {
      const c = s.charAt(i);
      switch (c) {
        case "<":
          escaped += "&lt;";
          break;
        case ">":
          escaped += "&gt;";
          break;
        case "&":
          escaped += "&amp;";
          break;
        case '"':
          escaped += "&quot;";
          break;
        default:
          escaped += c;
          break;
      }
    }
    return escaped;
  };
  const _createHalfASCII = function(margin) {
    const cellSize = 1;
    margin = typeof margin == "undefined" ? cellSize * 2 : margin;
    const size = _this.getModuleCount() * cellSize + margin * 2;
    const min = margin;
    const max = size - margin;
    let y, x, r1, r2, p;
    const blocks = {
      "██": "█",
      "█ ": "▀",
      " █": "▄",
      "  ": " "
    };
    const blocksLastLineNoMargin = {
      "██": "▀",
      "█ ": "▀",
      " █": " ",
      "  ": " "
    };
    let ascii = "";
    for (y = 0; y < size; y += 2) {
      r1 = Math.floor((y - min) / cellSize);
      r2 = Math.floor((y + 1 - min) / cellSize);
      for (x = 0; x < size; x += 1) {
        p = "█";
        if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
          p = " ";
        }
        if (min <= x && x < max && min <= y + 1 && y + 1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
          p += " ";
        } else {
          p += "█";
        }
        ascii += margin < 1 && y + 1 >= max ? blocksLastLineNoMargin[p] : blocks[p];
      }
      ascii += "\n";
    }
    if (size % 2 && margin > 0) {
      return ascii.substring(0, ascii.length - size - 1) + Array(size + 1).join("▀");
    }
    return ascii.substring(0, ascii.length - 1);
  };
  _this.createASCII = function(cellSize, margin) {
    cellSize = cellSize || 1;
    if (cellSize < 2) {
      return _createHalfASCII(margin);
    }
    cellSize -= 1;
    margin = typeof margin == "undefined" ? cellSize * 2 : margin;
    const size = _this.getModuleCount() * cellSize + margin * 2;
    const min = margin;
    const max = size - margin;
    let y, x, r, p;
    const white = Array(cellSize + 1).join("██");
    const black = Array(cellSize + 1).join("  ");
    let ascii = "";
    let line = "";
    for (y = 0; y < size; y += 1) {
      r = Math.floor((y - min) / cellSize);
      line = "";
      for (x = 0; x < size; x += 1) {
        p = 1;
        if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
          p = 0;
        }
        line += p ? white : black;
      }
      for (r = 0; r < cellSize; r += 1) {
        ascii += line + "\n";
      }
    }
    return ascii.substring(0, ascii.length - 1);
  };
  _this.renderTo2dContext = function(context, cellSize) {
    cellSize = cellSize || 2;
    const length = _this.getModuleCount();
    for (let row = 0; row < length; row++) {
      for (let col = 0; col < length; col++) {
        context.fillStyle = _this.isDark(row, col) ? "black" : "white";
        context.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
      }
    }
  };
  return _this;
};
qrcode.stringToBytes = function(s) {
  const bytes = [];
  for (let i = 0; i < s.length; i += 1) {
    const c = s.charCodeAt(i);
    bytes.push(c & 255);
  }
  return bytes;
};
qrcode.createStringToBytes = function(unicodeData, numChars) {
  const unicodeMap = (function() {
    const bin = base64DecodeInputStream(unicodeData);
    const read = function() {
      const b = bin.read();
      if (b == -1) throw "eof";
      return b;
    };
    let count = 0;
    const unicodeMap2 = {};
    while (true) {
      const b0 = bin.read();
      if (b0 == -1) break;
      const b1 = read();
      const b2 = read();
      const b3 = read();
      const k = String.fromCharCode(b0 << 8 | b1);
      const v = b2 << 8 | b3;
      unicodeMap2[k] = v;
      count += 1;
    }
    if (count != numChars) {
      throw count + " != " + numChars;
    }
    return unicodeMap2;
  })();
  const unknownChar = "?".charCodeAt(0);
  return function(s) {
    const bytes = [];
    for (let i = 0; i < s.length; i += 1) {
      const c = s.charCodeAt(i);
      if (c < 128) {
        bytes.push(c);
      } else {
        const b = unicodeMap[s.charAt(i)];
        if (typeof b == "number") {
          if ((b & 255) == b) {
            bytes.push(b);
          } else {
            bytes.push(b >>> 8);
            bytes.push(b & 255);
          }
        } else {
          bytes.push(unknownChar);
        }
      }
    }
    return bytes;
  };
};
var QRMode = {
  MODE_NUMBER: 1 << 0,
  MODE_ALPHA_NUM: 1 << 1,
  MODE_8BIT_BYTE: 1 << 2,
  MODE_KANJI: 1 << 3
};
var QRErrorCorrectionLevel = {
  L: 1,
  M: 0,
  Q: 3,
  H: 2
};
var QRMaskPattern = {
  PATTERN000: 0,
  PATTERN001: 1,
  PATTERN010: 2,
  PATTERN011: 3,
  PATTERN100: 4,
  PATTERN101: 5,
  PATTERN110: 6,
  PATTERN111: 7
};
var QRUtil = (function() {
  const PATTERN_POSITION_TABLE = [
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50],
    [6, 30, 54],
    [6, 32, 58],
    [6, 34, 62],
    [6, 26, 46, 66],
    [6, 26, 48, 70],
    [6, 26, 50, 74],
    [6, 30, 54, 78],
    [6, 30, 56, 82],
    [6, 30, 58, 86],
    [6, 34, 62, 90],
    [6, 28, 50, 72, 94],
    [6, 26, 50, 74, 98],
    [6, 30, 54, 78, 102],
    [6, 28, 54, 80, 106],
    [6, 32, 58, 84, 110],
    [6, 30, 58, 86, 114],
    [6, 34, 62, 90, 118],
    [6, 26, 50, 74, 98, 122],
    [6, 30, 54, 78, 102, 126],
    [6, 26, 52, 78, 104, 130],
    [6, 30, 56, 82, 108, 134],
    [6, 34, 60, 86, 112, 138],
    [6, 30, 58, 86, 114, 142],
    [6, 34, 62, 90, 118, 146],
    [6, 30, 54, 78, 102, 126, 150],
    [6, 24, 50, 76, 102, 128, 154],
    [6, 28, 54, 80, 106, 132, 158],
    [6, 32, 58, 84, 110, 136, 162],
    [6, 26, 54, 82, 110, 138, 166],
    [6, 30, 58, 86, 114, 142, 170]
  ];
  const G15 = 1 << 10 | 1 << 8 | 1 << 5 | 1 << 4 | 1 << 2 | 1 << 1 | 1 << 0;
  const G18 = 1 << 12 | 1 << 11 | 1 << 10 | 1 << 9 | 1 << 8 | 1 << 5 | 1 << 2 | 1 << 0;
  const G15_MASK = 1 << 14 | 1 << 12 | 1 << 10 | 1 << 4 | 1 << 1;
  const _this = {};
  const getBCHDigit = function(data) {
    let digit = 0;
    while (data != 0) {
      digit += 1;
      data >>>= 1;
    }
    return digit;
  };
  _this.getBCHTypeInfo = function(data) {
    let d = data << 10;
    while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
      d ^= G15 << getBCHDigit(d) - getBCHDigit(G15);
    }
    return (data << 10 | d) ^ G15_MASK;
  };
  _this.getBCHTypeNumber = function(data) {
    let d = data << 12;
    while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
      d ^= G18 << getBCHDigit(d) - getBCHDigit(G18);
    }
    return data << 12 | d;
  };
  _this.getPatternPosition = function(typeNumber) {
    return PATTERN_POSITION_TABLE[typeNumber - 1];
  };
  _this.getMaskFunction = function(maskPattern) {
    switch (maskPattern) {
      case QRMaskPattern.PATTERN000:
        return function(i, j) {
          return (i + j) % 2 == 0;
        };
      case QRMaskPattern.PATTERN001:
        return function(i, j) {
          return i % 2 == 0;
        };
      case QRMaskPattern.PATTERN010:
        return function(i, j) {
          return j % 3 == 0;
        };
      case QRMaskPattern.PATTERN011:
        return function(i, j) {
          return (i + j) % 3 == 0;
        };
      case QRMaskPattern.PATTERN100:
        return function(i, j) {
          return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 == 0;
        };
      case QRMaskPattern.PATTERN101:
        return function(i, j) {
          return i * j % 2 + i * j % 3 == 0;
        };
      case QRMaskPattern.PATTERN110:
        return function(i, j) {
          return (i * j % 2 + i * j % 3) % 2 == 0;
        };
      case QRMaskPattern.PATTERN111:
        return function(i, j) {
          return (i * j % 3 + (i + j) % 2) % 2 == 0;
        };
      default:
        throw "bad maskPattern:" + maskPattern;
    }
  };
  _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
    let a = qrPolynomial([1], 0);
    for (let i = 0; i < errorCorrectLength; i += 1) {
      a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0));
    }
    return a;
  };
  _this.getLengthInBits = function(mode, type) {
    if (1 <= type && type < 10) {
      switch (mode) {
        case QRMode.MODE_NUMBER:
          return 10;
        case QRMode.MODE_ALPHA_NUM:
          return 9;
        case QRMode.MODE_8BIT_BYTE:
          return 8;
        case QRMode.MODE_KANJI:
          return 8;
        default:
          throw "mode:" + mode;
      }
    } else if (type < 27) {
      switch (mode) {
        case QRMode.MODE_NUMBER:
          return 12;
        case QRMode.MODE_ALPHA_NUM:
          return 11;
        case QRMode.MODE_8BIT_BYTE:
          return 16;
        case QRMode.MODE_KANJI:
          return 10;
        default:
          throw "mode:" + mode;
      }
    } else if (type < 41) {
      switch (mode) {
        case QRMode.MODE_NUMBER:
          return 14;
        case QRMode.MODE_ALPHA_NUM:
          return 13;
        case QRMode.MODE_8BIT_BYTE:
          return 16;
        case QRMode.MODE_KANJI:
          return 12;
        default:
          throw "mode:" + mode;
      }
    } else {
      throw "type:" + type;
    }
  };
  _this.getLostPoint = function(qrcode2) {
    const moduleCount = qrcode2.getModuleCount();
    let lostPoint = 0;
    for (let row = 0; row < moduleCount; row += 1) {
      for (let col = 0; col < moduleCount; col += 1) {
        let sameCount = 0;
        const dark = qrcode2.isDark(row, col);
        for (let r = -1; r <= 1; r += 1) {
          if (row + r < 0 || moduleCount <= row + r) {
            continue;
          }
          for (let c = -1; c <= 1; c += 1) {
            if (col + c < 0 || moduleCount <= col + c) {
              continue;
            }
            if (r == 0 && c == 0) {
              continue;
            }
            if (dark == qrcode2.isDark(row + r, col + c)) {
              sameCount += 1;
            }
          }
        }
        if (sameCount > 5) {
          lostPoint += 3 + sameCount - 5;
        }
      }
    }
    ;
    for (let row = 0; row < moduleCount - 1; row += 1) {
      for (let col = 0; col < moduleCount - 1; col += 1) {
        let count = 0;
        if (qrcode2.isDark(row, col)) count += 1;
        if (qrcode2.isDark(row + 1, col)) count += 1;
        if (qrcode2.isDark(row, col + 1)) count += 1;
        if (qrcode2.isDark(row + 1, col + 1)) count += 1;
        if (count == 0 || count == 4) {
          lostPoint += 3;
        }
      }
    }
    for (let row = 0; row < moduleCount; row += 1) {
      for (let col = 0; col < moduleCount - 6; col += 1) {
        if (qrcode2.isDark(row, col) && !qrcode2.isDark(row, col + 1) && qrcode2.isDark(row, col + 2) && qrcode2.isDark(row, col + 3) && qrcode2.isDark(row, col + 4) && !qrcode2.isDark(row, col + 5) && qrcode2.isDark(row, col + 6)) {
          lostPoint += 40;
        }
      }
    }
    for (let col = 0; col < moduleCount; col += 1) {
      for (let row = 0; row < moduleCount - 6; row += 1) {
        if (qrcode2.isDark(row, col) && !qrcode2.isDark(row + 1, col) && qrcode2.isDark(row + 2, col) && qrcode2.isDark(row + 3, col) && qrcode2.isDark(row + 4, col) && !qrcode2.isDark(row + 5, col) && qrcode2.isDark(row + 6, col)) {
          lostPoint += 40;
        }
      }
    }
    let darkCount = 0;
    for (let col = 0; col < moduleCount; col += 1) {
      for (let row = 0; row < moduleCount; row += 1) {
        if (qrcode2.isDark(row, col)) {
          darkCount += 1;
        }
      }
    }
    const ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
    lostPoint += ratio * 10;
    return lostPoint;
  };
  return _this;
})();
var QRMath = (function() {
  const EXP_TABLE = new Array(256);
  const LOG_TABLE = new Array(256);
  for (let i = 0; i < 8; i += 1) {
    EXP_TABLE[i] = 1 << i;
  }
  for (let i = 8; i < 256; i += 1) {
    EXP_TABLE[i] = EXP_TABLE[i - 4] ^ EXP_TABLE[i - 5] ^ EXP_TABLE[i - 6] ^ EXP_TABLE[i - 8];
  }
  for (let i = 0; i < 255; i += 1) {
    LOG_TABLE[EXP_TABLE[i]] = i;
  }
  const _this = {};
  _this.glog = function(n) {
    if (n < 1) {
      throw "glog(" + n + ")";
    }
    return LOG_TABLE[n];
  };
  _this.gexp = function(n) {
    while (n < 0) {
      n += 255;
    }
    while (n >= 256) {
      n -= 255;
    }
    return EXP_TABLE[n];
  };
  return _this;
})();
var qrPolynomial = function(num, shift) {
  if (typeof num.length == "undefined") {
    throw num.length + "/" + shift;
  }
  const _num = (function() {
    let offset = 0;
    while (offset < num.length && num[offset] == 0) {
      offset += 1;
    }
    const _num2 = new Array(num.length - offset + shift);
    for (let i = 0; i < num.length - offset; i += 1) {
      _num2[i] = num[i + offset];
    }
    return _num2;
  })();
  const _this = {};
  _this.getAt = function(index) {
    return _num[index];
  };
  _this.getLength = function() {
    return _num.length;
  };
  _this.multiply = function(e) {
    const num2 = new Array(_this.getLength() + e.getLength() - 1);
    for (let i = 0; i < _this.getLength(); i += 1) {
      for (let j = 0; j < e.getLength(); j += 1) {
        num2[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i)) + QRMath.glog(e.getAt(j)));
      }
    }
    return qrPolynomial(num2, 0);
  };
  _this.mod = function(e) {
    if (_this.getLength() - e.getLength() < 0) {
      return _this;
    }
    const ratio = QRMath.glog(_this.getAt(0)) - QRMath.glog(e.getAt(0));
    const num2 = new Array(_this.getLength());
    for (let i = 0; i < _this.getLength(); i += 1) {
      num2[i] = _this.getAt(i);
    }
    for (let i = 0; i < e.getLength(); i += 1) {
      num2[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i)) + ratio);
    }
    return qrPolynomial(num2, 0).mod(e);
  };
  return _this;
};
var QRRSBlock = (function() {
  const RS_BLOCK_TABLE = [
    // L
    // M
    // Q
    // H
    // 1
    [1, 26, 19],
    [1, 26, 16],
    [1, 26, 13],
    [1, 26, 9],
    // 2
    [1, 44, 34],
    [1, 44, 28],
    [1, 44, 22],
    [1, 44, 16],
    // 3
    [1, 70, 55],
    [1, 70, 44],
    [2, 35, 17],
    [2, 35, 13],
    // 4
    [1, 100, 80],
    [2, 50, 32],
    [2, 50, 24],
    [4, 25, 9],
    // 5
    [1, 134, 108],
    [2, 67, 43],
    [2, 33, 15, 2, 34, 16],
    [2, 33, 11, 2, 34, 12],
    // 6
    [2, 86, 68],
    [4, 43, 27],
    [4, 43, 19],
    [4, 43, 15],
    // 7
    [2, 98, 78],
    [4, 49, 31],
    [2, 32, 14, 4, 33, 15],
    [4, 39, 13, 1, 40, 14],
    // 8
    [2, 121, 97],
    [2, 60, 38, 2, 61, 39],
    [4, 40, 18, 2, 41, 19],
    [4, 40, 14, 2, 41, 15],
    // 9
    [2, 146, 116],
    [3, 58, 36, 2, 59, 37],
    [4, 36, 16, 4, 37, 17],
    [4, 36, 12, 4, 37, 13],
    // 10
    [2, 86, 68, 2, 87, 69],
    [4, 69, 43, 1, 70, 44],
    [6, 43, 19, 2, 44, 20],
    [6, 43, 15, 2, 44, 16],
    // 11
    [4, 101, 81],
    [1, 80, 50, 4, 81, 51],
    [4, 50, 22, 4, 51, 23],
    [3, 36, 12, 8, 37, 13],
    // 12
    [2, 116, 92, 2, 117, 93],
    [6, 58, 36, 2, 59, 37],
    [4, 46, 20, 6, 47, 21],
    [7, 42, 14, 4, 43, 15],
    // 13
    [4, 133, 107],
    [8, 59, 37, 1, 60, 38],
    [8, 44, 20, 4, 45, 21],
    [12, 33, 11, 4, 34, 12],
    // 14
    [3, 145, 115, 1, 146, 116],
    [4, 64, 40, 5, 65, 41],
    [11, 36, 16, 5, 37, 17],
    [11, 36, 12, 5, 37, 13],
    // 15
    [5, 109, 87, 1, 110, 88],
    [5, 65, 41, 5, 66, 42],
    [5, 54, 24, 7, 55, 25],
    [11, 36, 12, 7, 37, 13],
    // 16
    [5, 122, 98, 1, 123, 99],
    [7, 73, 45, 3, 74, 46],
    [15, 43, 19, 2, 44, 20],
    [3, 45, 15, 13, 46, 16],
    // 17
    [1, 135, 107, 5, 136, 108],
    [10, 74, 46, 1, 75, 47],
    [1, 50, 22, 15, 51, 23],
    [2, 42, 14, 17, 43, 15],
    // 18
    [5, 150, 120, 1, 151, 121],
    [9, 69, 43, 4, 70, 44],
    [17, 50, 22, 1, 51, 23],
    [2, 42, 14, 19, 43, 15],
    // 19
    [3, 141, 113, 4, 142, 114],
    [3, 70, 44, 11, 71, 45],
    [17, 47, 21, 4, 48, 22],
    [9, 39, 13, 16, 40, 14],
    // 20
    [3, 135, 107, 5, 136, 108],
    [3, 67, 41, 13, 68, 42],
    [15, 54, 24, 5, 55, 25],
    [15, 43, 15, 10, 44, 16],
    // 21
    [4, 144, 116, 4, 145, 117],
    [17, 68, 42],
    [17, 50, 22, 6, 51, 23],
    [19, 46, 16, 6, 47, 17],
    // 22
    [2, 139, 111, 7, 140, 112],
    [17, 74, 46],
    [7, 54, 24, 16, 55, 25],
    [34, 37, 13],
    // 23
    [4, 151, 121, 5, 152, 122],
    [4, 75, 47, 14, 76, 48],
    [11, 54, 24, 14, 55, 25],
    [16, 45, 15, 14, 46, 16],
    // 24
    [6, 147, 117, 4, 148, 118],
    [6, 73, 45, 14, 74, 46],
    [11, 54, 24, 16, 55, 25],
    [30, 46, 16, 2, 47, 17],
    // 25
    [8, 132, 106, 4, 133, 107],
    [8, 75, 47, 13, 76, 48],
    [7, 54, 24, 22, 55, 25],
    [22, 45, 15, 13, 46, 16],
    // 26
    [10, 142, 114, 2, 143, 115],
    [19, 74, 46, 4, 75, 47],
    [28, 50, 22, 6, 51, 23],
    [33, 46, 16, 4, 47, 17],
    // 27
    [8, 152, 122, 4, 153, 123],
    [22, 73, 45, 3, 74, 46],
    [8, 53, 23, 26, 54, 24],
    [12, 45, 15, 28, 46, 16],
    // 28
    [3, 147, 117, 10, 148, 118],
    [3, 73, 45, 23, 74, 46],
    [4, 54, 24, 31, 55, 25],
    [11, 45, 15, 31, 46, 16],
    // 29
    [7, 146, 116, 7, 147, 117],
    [21, 73, 45, 7, 74, 46],
    [1, 53, 23, 37, 54, 24],
    [19, 45, 15, 26, 46, 16],
    // 30
    [5, 145, 115, 10, 146, 116],
    [19, 75, 47, 10, 76, 48],
    [15, 54, 24, 25, 55, 25],
    [23, 45, 15, 25, 46, 16],
    // 31
    [13, 145, 115, 3, 146, 116],
    [2, 74, 46, 29, 75, 47],
    [42, 54, 24, 1, 55, 25],
    [23, 45, 15, 28, 46, 16],
    // 32
    [17, 145, 115],
    [10, 74, 46, 23, 75, 47],
    [10, 54, 24, 35, 55, 25],
    [19, 45, 15, 35, 46, 16],
    // 33
    [17, 145, 115, 1, 146, 116],
    [14, 74, 46, 21, 75, 47],
    [29, 54, 24, 19, 55, 25],
    [11, 45, 15, 46, 46, 16],
    // 34
    [13, 145, 115, 6, 146, 116],
    [14, 74, 46, 23, 75, 47],
    [44, 54, 24, 7, 55, 25],
    [59, 46, 16, 1, 47, 17],
    // 35
    [12, 151, 121, 7, 152, 122],
    [12, 75, 47, 26, 76, 48],
    [39, 54, 24, 14, 55, 25],
    [22, 45, 15, 41, 46, 16],
    // 36
    [6, 151, 121, 14, 152, 122],
    [6, 75, 47, 34, 76, 48],
    [46, 54, 24, 10, 55, 25],
    [2, 45, 15, 64, 46, 16],
    // 37
    [17, 152, 122, 4, 153, 123],
    [29, 74, 46, 14, 75, 47],
    [49, 54, 24, 10, 55, 25],
    [24, 45, 15, 46, 46, 16],
    // 38
    [4, 152, 122, 18, 153, 123],
    [13, 74, 46, 32, 75, 47],
    [48, 54, 24, 14, 55, 25],
    [42, 45, 15, 32, 46, 16],
    // 39
    [20, 147, 117, 4, 148, 118],
    [40, 75, 47, 7, 76, 48],
    [43, 54, 24, 22, 55, 25],
    [10, 45, 15, 67, 46, 16],
    // 40
    [19, 148, 118, 6, 149, 119],
    [18, 75, 47, 31, 76, 48],
    [34, 54, 24, 34, 55, 25],
    [20, 45, 15, 61, 46, 16]
  ];
  const qrRSBlock = function(totalCount, dataCount) {
    const _this2 = {};
    _this2.totalCount = totalCount;
    _this2.dataCount = dataCount;
    return _this2;
  };
  const _this = {};
  const getRsBlockTable = function(typeNumber, errorCorrectionLevel) {
    switch (errorCorrectionLevel) {
      case QRErrorCorrectionLevel.L:
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
      case QRErrorCorrectionLevel.M:
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
      case QRErrorCorrectionLevel.Q:
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
      case QRErrorCorrectionLevel.H:
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
      default:
        return void 0;
    }
  };
  _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {
    const rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);
    if (typeof rsBlock == "undefined") {
      throw "bad rs block @ typeNumber:" + typeNumber + "/errorCorrectionLevel:" + errorCorrectionLevel;
    }
    const length = rsBlock.length / 3;
    const list = [];
    for (let i = 0; i < length; i += 1) {
      const count = rsBlock[i * 3 + 0];
      const totalCount = rsBlock[i * 3 + 1];
      const dataCount = rsBlock[i * 3 + 2];
      for (let j = 0; j < count; j += 1) {
        list.push(qrRSBlock(totalCount, dataCount));
      }
    }
    return list;
  };
  return _this;
})();
var qrBitBuffer = function() {
  const _buffer = [];
  let _length = 0;
  const _this = {};
  _this.getBuffer = function() {
    return _buffer;
  };
  _this.getAt = function(index) {
    const bufIndex = Math.floor(index / 8);
    return (_buffer[bufIndex] >>> 7 - index % 8 & 1) == 1;
  };
  _this.put = function(num, length) {
    for (let i = 0; i < length; i += 1) {
      _this.putBit((num >>> length - i - 1 & 1) == 1);
    }
  };
  _this.getLengthInBits = function() {
    return _length;
  };
  _this.putBit = function(bit) {
    const bufIndex = Math.floor(_length / 8);
    if (_buffer.length <= bufIndex) {
      _buffer.push(0);
    }
    if (bit) {
      _buffer[bufIndex] |= 128 >>> _length % 8;
    }
    _length += 1;
  };
  return _this;
};
var qrNumber = function(data) {
  const _mode = QRMode.MODE_NUMBER;
  const _data = data;
  const _this = {};
  _this.getMode = function() {
    return _mode;
  };
  _this.getLength = function(buffer) {
    return _data.length;
  };
  _this.write = function(buffer) {
    const data2 = _data;
    let i = 0;
    while (i + 2 < data2.length) {
      buffer.put(strToNum(data2.substring(i, i + 3)), 10);
      i += 3;
    }
    if (i < data2.length) {
      if (data2.length - i == 1) {
        buffer.put(strToNum(data2.substring(i, i + 1)), 4);
      } else if (data2.length - i == 2) {
        buffer.put(strToNum(data2.substring(i, i + 2)), 7);
      }
    }
  };
  const strToNum = function(s) {
    let num = 0;
    for (let i = 0; i < s.length; i += 1) {
      num = num * 10 + chatToNum(s.charAt(i));
    }
    return num;
  };
  const chatToNum = function(c) {
    if ("0" <= c && c <= "9") {
      return c.charCodeAt(0) - "0".charCodeAt(0);
    }
    throw "illegal char :" + c;
  };
  return _this;
};
var qrAlphaNum = function(data) {
  const _mode = QRMode.MODE_ALPHA_NUM;
  const _data = data;
  const _this = {};
  _this.getMode = function() {
    return _mode;
  };
  _this.getLength = function(buffer) {
    return _data.length;
  };
  _this.write = function(buffer) {
    const s = _data;
    let i = 0;
    while (i + 1 < s.length) {
      buffer.put(
        getCode(s.charAt(i)) * 45 + getCode(s.charAt(i + 1)),
        11
      );
      i += 2;
    }
    if (i < s.length) {
      buffer.put(getCode(s.charAt(i)), 6);
    }
  };
  const getCode = function(c) {
    if ("0" <= c && c <= "9") {
      return c.charCodeAt(0) - "0".charCodeAt(0);
    } else if ("A" <= c && c <= "Z") {
      return c.charCodeAt(0) - "A".charCodeAt(0) + 10;
    } else {
      switch (c) {
        case " ":
          return 36;
        case "$":
          return 37;
        case "%":
          return 38;
        case "*":
          return 39;
        case "+":
          return 40;
        case "-":
          return 41;
        case ".":
          return 42;
        case "/":
          return 43;
        case ":":
          return 44;
        default:
          throw "illegal char :" + c;
      }
    }
  };
  return _this;
};
var qr8BitByte = function(data) {
  const _mode = QRMode.MODE_8BIT_BYTE;
  const _data = data;
  const _bytes = qrcode.stringToBytes(data);
  const _this = {};
  _this.getMode = function() {
    return _mode;
  };
  _this.getLength = function(buffer) {
    return _bytes.length;
  };
  _this.write = function(buffer) {
    for (let i = 0; i < _bytes.length; i += 1) {
      buffer.put(_bytes[i], 8);
    }
  };
  return _this;
};
var qrKanji = function(data) {
  const _mode = QRMode.MODE_KANJI;
  const _data = data;
  const stringToBytes2 = qrcode.stringToBytes;
  !(function(c, code) {
    const test = stringToBytes2(c);
    if (test.length != 2 || (test[0] << 8 | test[1]) != code) {
      throw "sjis not supported.";
    }
  })("友", 38726);
  const _bytes = stringToBytes2(data);
  const _this = {};
  _this.getMode = function() {
    return _mode;
  };
  _this.getLength = function(buffer) {
    return ~~(_bytes.length / 2);
  };
  _this.write = function(buffer) {
    const data2 = _bytes;
    let i = 0;
    while (i + 1 < data2.length) {
      let c = (255 & data2[i]) << 8 | 255 & data2[i + 1];
      if (33088 <= c && c <= 40956) {
        c -= 33088;
      } else if (57408 <= c && c <= 60351) {
        c -= 49472;
      } else {
        throw "illegal char at " + (i + 1) + "/" + c;
      }
      c = (c >>> 8 & 255) * 192 + (c & 255);
      buffer.put(c, 13);
      i += 2;
    }
    if (i < data2.length) {
      throw "illegal char at " + (i + 1);
    }
  };
  return _this;
};
var byteArrayOutputStream = function() {
  const _bytes = [];
  const _this = {};
  _this.writeByte = function(b) {
    _bytes.push(b & 255);
  };
  _this.writeShort = function(i) {
    _this.writeByte(i);
    _this.writeByte(i >>> 8);
  };
  _this.writeBytes = function(b, off, len) {
    off = off || 0;
    len = len || b.length;
    for (let i = 0; i < len; i += 1) {
      _this.writeByte(b[i + off]);
    }
  };
  _this.writeString = function(s) {
    for (let i = 0; i < s.length; i += 1) {
      _this.writeByte(s.charCodeAt(i));
    }
  };
  _this.toByteArray = function() {
    return _bytes;
  };
  _this.toString = function() {
    let s = "";
    s += "[";
    for (let i = 0; i < _bytes.length; i += 1) {
      if (i > 0) {
        s += ",";
      }
      s += _bytes[i];
    }
    s += "]";
    return s;
  };
  return _this;
};
var base64EncodeOutputStream = function() {
  let _buffer = 0;
  let _buflen = 0;
  let _length = 0;
  let _base64 = "";
  const _this = {};
  const writeEncoded = function(b) {
    _base64 += String.fromCharCode(encode(b & 63));
  };
  const encode = function(n) {
    if (n < 0) {
      throw "n:" + n;
    } else if (n < 26) {
      return 65 + n;
    } else if (n < 52) {
      return 97 + (n - 26);
    } else if (n < 62) {
      return 48 + (n - 52);
    } else if (n == 62) {
      return 43;
    } else if (n == 63) {
      return 47;
    } else {
      throw "n:" + n;
    }
  };
  _this.writeByte = function(n) {
    _buffer = _buffer << 8 | n & 255;
    _buflen += 8;
    _length += 1;
    while (_buflen >= 6) {
      writeEncoded(_buffer >>> _buflen - 6);
      _buflen -= 6;
    }
  };
  _this.flush = function() {
    if (_buflen > 0) {
      writeEncoded(_buffer << 6 - _buflen);
      _buffer = 0;
      _buflen = 0;
    }
    if (_length % 3 != 0) {
      const padlen = 3 - _length % 3;
      for (let i = 0; i < padlen; i += 1) {
        _base64 += "=";
      }
    }
  };
  _this.toString = function() {
    return _base64;
  };
  return _this;
};
var base64DecodeInputStream = function(str) {
  const _str = str;
  let _pos = 0;
  let _buffer = 0;
  let _buflen = 0;
  const _this = {};
  _this.read = function() {
    while (_buflen < 8) {
      if (_pos >= _str.length) {
        if (_buflen == 0) {
          return -1;
        }
        throw "unexpected end of file./" + _buflen;
      }
      const c = _str.charAt(_pos);
      _pos += 1;
      if (c == "=") {
        _buflen = 0;
        return -1;
      } else if (c.match(/^\s$/)) {
        continue;
      }
      _buffer = _buffer << 6 | decode(c.charCodeAt(0));
      _buflen += 6;
    }
    const n = _buffer >>> _buflen - 8 & 255;
    _buflen -= 8;
    return n;
  };
  const decode = function(c) {
    if (65 <= c && c <= 90) {
      return c - 65;
    } else if (97 <= c && c <= 122) {
      return c - 97 + 26;
    } else if (48 <= c && c <= 57) {
      return c - 48 + 52;
    } else if (c == 43) {
      return 62;
    } else if (c == 47) {
      return 63;
    } else {
      throw "c:" + c;
    }
  };
  return _this;
};
var gifImage = function(width, height) {
  const _width = width;
  const _height = height;
  const _data = new Array(width * height);
  const _this = {};
  _this.setPixel = function(x, y, pixel) {
    _data[y * _width + x] = pixel;
  };
  _this.write = function(out) {
    out.writeString("GIF87a");
    out.writeShort(_width);
    out.writeShort(_height);
    out.writeByte(128);
    out.writeByte(0);
    out.writeByte(0);
    out.writeByte(0);
    out.writeByte(0);
    out.writeByte(0);
    out.writeByte(255);
    out.writeByte(255);
    out.writeByte(255);
    out.writeString(",");
    out.writeShort(0);
    out.writeShort(0);
    out.writeShort(_width);
    out.writeShort(_height);
    out.writeByte(0);
    const lzwMinCodeSize = 2;
    const raster = getLZWRaster(lzwMinCodeSize);
    out.writeByte(lzwMinCodeSize);
    let offset = 0;
    while (raster.length - offset > 255) {
      out.writeByte(255);
      out.writeBytes(raster, offset, 255);
      offset += 255;
    }
    out.writeByte(raster.length - offset);
    out.writeBytes(raster, offset, raster.length - offset);
    out.writeByte(0);
    out.writeString(";");
  };
  const bitOutputStream = function(out) {
    const _out = out;
    let _bitLength = 0;
    let _bitBuffer = 0;
    const _this2 = {};
    _this2.write = function(data, length) {
      if (data >>> length != 0) {
        throw "length over";
      }
      while (_bitLength + length >= 8) {
        _out.writeByte(255 & (data << _bitLength | _bitBuffer));
        length -= 8 - _bitLength;
        data >>>= 8 - _bitLength;
        _bitBuffer = 0;
        _bitLength = 0;
      }
      _bitBuffer = data << _bitLength | _bitBuffer;
      _bitLength = _bitLength + length;
    };
    _this2.flush = function() {
      if (_bitLength > 0) {
        _out.writeByte(_bitBuffer);
      }
    };
    return _this2;
  };
  const getLZWRaster = function(lzwMinCodeSize) {
    const clearCode = 1 << lzwMinCodeSize;
    const endCode = (1 << lzwMinCodeSize) + 1;
    let bitLength = lzwMinCodeSize + 1;
    const table = lzwTable();
    for (let i = 0; i < clearCode; i += 1) {
      table.add(String.fromCharCode(i));
    }
    table.add(String.fromCharCode(clearCode));
    table.add(String.fromCharCode(endCode));
    const byteOut = byteArrayOutputStream();
    const bitOut = bitOutputStream(byteOut);
    bitOut.write(clearCode, bitLength);
    let dataIndex = 0;
    let s = String.fromCharCode(_data[dataIndex]);
    dataIndex += 1;
    while (dataIndex < _data.length) {
      const c = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;
      if (table.contains(s + c)) {
        s = s + c;
      } else {
        bitOut.write(table.indexOf(s), bitLength);
        if (table.size() < 4095) {
          if (table.size() == 1 << bitLength) {
            bitLength += 1;
          }
          table.add(s + c);
        }
        s = c;
      }
    }
    bitOut.write(table.indexOf(s), bitLength);
    bitOut.write(endCode, bitLength);
    bitOut.flush();
    return byteOut.toByteArray();
  };
  const lzwTable = function() {
    const _map = {};
    let _size = 0;
    const _this2 = {};
    _this2.add = function(key) {
      if (_this2.contains(key)) {
        throw "dup key:" + key;
      }
      _map[key] = _size;
      _size += 1;
    };
    _this2.size = function() {
      return _size;
    };
    _this2.indexOf = function(key) {
      return _map[key];
    };
    _this2.contains = function(key) {
      return typeof _map[key] != "undefined";
    };
    return _this2;
  };
  return _this;
};
var createDataURL = function(width, height, getPixel) {
  const gif = gifImage(width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      gif.setPixel(x, y, getPixel(x, y));
    }
  }
  const b = byteArrayOutputStream();
  gif.write(b);
  const base64 = base64EncodeOutputStream();
  const bytes = b.toByteArray();
  for (let i = 0; i < bytes.length; i += 1) {
    base64.writeByte(bytes[i]);
  }
  base64.flush();
  return "data:image/gif;base64," + base64;
};
var qrcode_default = qrcode;
var stringToBytes = qrcode.stringToBytes;

// src/client/qr.js
function qrPath(text) {
  try {
    const qr = qrcode_default(0, "M");
    qr.addData(text);
    qr.make();
    const count = qr.getModuleCount();
    let d = "";
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (qr.isDark(row, col)) d += `M${col} ${row}h1v1h-1z`;
      }
    }
    return d;
  } catch {
    return "";
  }
}
function qrSize(text) {
  try {
    const qr = qrcode_default(0, "M");
    qr.addData(text);
    qr.make();
    return qr.getModuleCount();
  } catch {
    return 25;
  }
}

// src/client/styles.js
var STYLE_ID = "dsh-remote-link-styles";
var CSS = `
.dshrl-root {
  --dshrl-ink-1: var(--dsw-alias-label-primary, #e8e8ea);
  --dshrl-ink-2: var(--dsw-alias-label-secondary, #b9b9c0);
  --dshrl-ink-3: var(--dsw-alias-label-tertiary, #8b8b93);
  /* 描边：宿主给的 border-l2 在浅色下是 10% 黑，够用；border-secondary 有的主题
     根本没定义（实测为 undefined），所以第二档自己用「文字色 + 透明度」推导，
     明暗两套主题都成立。 */
  --dshrl-line: var(--dsw-alias-border-l2, color-mix(in srgb, currentColor 12%, transparent));
  --dshrl-line-2: color-mix(in srgb, var(--dsw-alias-label-primary, #e8e8ea) 18%, transparent);
  --dshrl-bg-1: var(--dsw-alias-bg-layer-1, #17171a);
  --dshrl-bg-2: var(--dsw-alias-bg-layer-2, #202024);
  --dshrl-bg-3: var(--dsw-alias-bg-layer-3, #2a2a30);
  /* 实测：DSH 的三层 bg 在浅色主题下全是 #fff —— 卡片放上去会和页面糊成一片。
     所以「面板面」与「内嵌槽」都自己按文字色掺一点底色，靠明度差分层。 */
  --dshrl-surface: color-mix(in srgb, var(--dsw-alias-label-primary, #e8e8ea) 2.6%, var(--dshrl-bg-2));
  --dshrl-inset: color-mix(in srgb, var(--dsw-alias-label-primary, #e8e8ea) 4.5%, var(--dshrl-bg-1));
  /* 品牌色在这套皮肤里是近黑（#0f1115），当强调色用会「点亮等于变黑」。
     强调统一走 link 色（浅色主题实测 #4176e6），品牌色只留给主按钮，跟宿主一致。 */
  --dshrl-accent: var(--dsw-alias-link, #4176e6);
  --dshrl-brand: var(--dsw-alias-brand-primary, #4d6bfe);
  --dshrl-ok: var(--dsw-alias-state-success-primary, #37c26a);
  --dshrl-err: var(--dsw-alias-state-error-primary, #e5484d);
  --dshrl-warn: var(--dsw-alias-state-warn-primary, #e0a13a);
  --dshrl-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;

  height: 100%;
  overflow: auto;
  padding: 20px 22px 48px;
  box-sizing: border-box;
  color: var(--dshrl-ink-1);
  font-size: 13.5px;
  line-height: 1.55;
}

/* ── 页头 ─────────────────────────────────────────────────────────────── */

.dshrl-head {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  margin-bottom: 14px;
}
.dshrl-head-main { flex: 1; min-width: 0; }
.dshrl-title {
  margin: 0;
  font-size: 19px;
  font-weight: 600;
  letter-spacing: .2px;
}
.dshrl-sub {
  margin: 4px 0 0;
  color: var(--dshrl-ink-3);
  font-size: 12.5px;
}
.dshrl-head-pills { display: flex; gap: 8px; flex: none; flex-wrap: wrap; justify-content: flex-end; }

.dshrl-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  flex: none;
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--dshrl-line);
  background: var(--dshrl-surface);
  font-size: 12.5px;
  white-space: nowrap;
}
.dshrl-pill.is-accent {
  border-color: color-mix(in srgb, var(--dshrl-accent) 40%, transparent);
  background: color-mix(in srgb, var(--dshrl-accent) 10%, transparent);
  color: color-mix(in srgb, var(--dshrl-accent) 82%, var(--dshrl-ink-1));
}
.dshrl-dot {
  width: 7px; height: 7px; border-radius: 50%;
  background: var(--dshrl-ink-3);
  flex: none;
}
.dshrl-dot.is-on {
  background: var(--dshrl-ok);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dshrl-ok) 18%, transparent);
  animation: dshrl-pulse 2.4s ease-in-out infinite;
}
.dshrl-dot.is-err { background: var(--dshrl-err); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dshrl-err) 16%, transparent); }
.dshrl-dot.is-warn { background: var(--dshrl-warn); }
@keyframes dshrl-pulse {
  0%, 100% { opacity: 1 }
  50% { opacity: .42 }
}

/* ── 卡片 ─────────────────────────────────────────────────────────────── */

.dshrl-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
  gap: 14px;
  align-items: start;
}
.dshrl-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  /* 两张入口卡内容长度不同（公网那张多一个开关），拉伸成一等高，
     否则右边比左边长一截、看着像没对齐。 */
  align-items: stretch;
  margin-top: 14px;
}
@media (max-width: 960px) {
  .dshrl-grid, .dshrl-grid-2 { grid-template-columns: minmax(0, 1fr); }
}
.dshrl-col { display: flex; flex-direction: column; gap: 14px; min-width: 0; }

.dshrl-card {
  position: relative;
  border: 1px solid var(--dshrl-line);
  border-radius: 14px;
  background: var(--dshrl-surface);
  padding: 15px 16px 14px;
  min-width: 0;
  animation: dshrl-rise .22s ease-out both;
}
@keyframes dshrl-rise {
  from { opacity: 0; transform: translateY(4px) }
  to { opacity: 1; transform: none }
}
.dshrl-card.is-hero {
  padding: 17px 18px 15px;
  background:
    radial-gradient(120% 150% at 0% 0%, color-mix(in srgb, var(--dshrl-accent) 8%, transparent), transparent 60%),
    var(--dshrl-surface);
}
.dshrl-card-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 11px;
  min-width: 0;
}
.dshrl-card-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--dshrl-ink-2);
  letter-spacing: .4px;
  flex: none;
}
.dshrl-card-hint {
  margin-left: auto;
  font-size: 11.5px;
  color: var(--dshrl-ink-3);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ── 总览 ─────────────────────────────────────────────────────────────── */

.dshrl-hero-head { display: flex; align-items: flex-start; gap: 14px; flex-wrap: wrap; }
.dshrl-hero-text { flex: 1; min-width: 190px; }
.dshrl-hero-title { font-size: 17px; font-weight: 600; letter-spacing: .2px; }
.dshrl-hero-desc {
  margin-top: 3px;
  font-size: 12.5px;
  color: var(--dshrl-ink-3);
  word-break: break-word;
}
.dshrl-hero-desc b { color: var(--dshrl-ink-2); font-weight: 600; }

/* 拓扑：手机 ── 两条通道 ── 这台电脑 */
.dshrl-topo {
  display: grid;
  grid-template-columns: auto minmax(60px, 1fr) auto;
  align-items: center;
  gap: 12px;
  margin: 16px 0 2px;
}
.dshrl-node {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  width: 96px;
  text-align: center;
}
.dshrl-node-icon {
  width: 46px; height: 46px;
  border-radius: 14px;
  display: grid; place-items: center;
  border: 1px solid var(--dshrl-line);
  background: var(--dshrl-inset);
  color: var(--dshrl-ink-3);
  transition: color .2s, border-color .2s, box-shadow .2s, background .2s;
}
.dshrl-node-icon.is-on {
  color: #fff;
  border-color: transparent;
  background: linear-gradient(150deg,
    color-mix(in srgb, var(--dshrl-accent) 52%, #ffffff),
    var(--dshrl-accent));
  box-shadow: 0 6px 18px color-mix(in srgb, var(--dshrl-accent) 28%, transparent);
}
.dshrl-node-name { font-size: 12.5px; font-weight: 600; }
.dshrl-node-sub {
  font-size: 10.5px;
  color: var(--dshrl-ink-3);
  font-family: var(--dshrl-mono);
  max-width: 96px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dshrl-links { display: flex; flex-direction: column; gap: 9px; min-width: 0; }
.dshrl-linkrow { display: flex; align-items: center; gap: 8px; min-width: 0; }
.dshrl-linkrow-tag {
  flex: none;
  width: 40px;
  font-size: 11px;
  color: var(--dshrl-ink-3);
  text-align: right;
}
.dshrl-line {
  position: relative;
  flex: 1;
  min-width: 16px;
  height: 2px;
  border-radius: 2px;
  background-image: repeating-linear-gradient(90deg,
    var(--dshrl-line-2) 0 5px, transparent 5px 11px);
}
.dshrl-line::after {
  content: '';
  position: absolute;
  right: -1px; top: -3px;
  width: 0; height: 0;
  border-left: 5px solid var(--dshrl-line-2);
  border-top: 4px solid transparent;
  border-bottom: 4px solid transparent;
}
.dshrl-linkrow.is-on .dshrl-line {
  background-image: repeating-linear-gradient(90deg,
    var(--dshrl-ok) 0 5px, transparent 5px 11px);
  animation: dshrl-flow 1.15s linear infinite;
}
.dshrl-linkrow.is-on .dshrl-line::after { border-left-color: var(--dshrl-ok); }
.dshrl-linkrow.is-pub.is-on .dshrl-line {
  background-image: repeating-linear-gradient(90deg,
    var(--dshrl-accent) 0 5px, transparent 5px 11px);
  animation-direction: reverse;
}
.dshrl-linkrow.is-pub.is-on .dshrl-line::after { border-left-color: var(--dshrl-accent); }
@keyframes dshrl-flow {
  from { background-position: 0 0 }
  to { background-position: 11px 0 }
}
.dshrl-linkrow-val {
  flex: none;
  max-width: 42%;
  font-size: 10.5px;
  font-family: var(--dshrl-mono);
  color: var(--dshrl-ink-3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dshrl-linkrow-val.is-on { color: var(--dshrl-ok); }
.dshrl-linkrow.is-pub .dshrl-linkrow-val.is-on { color: color-mix(in srgb, var(--dshrl-accent) 85%, var(--dshrl-ink-1)); }

/* 指标条 */
.dshrl-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 9px;
  margin-top: 15px;
}
@media (max-width: 700px) { .dshrl-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.dshrl-stat {
  border: 1px solid var(--dshrl-line);
  border-radius: 11px;
  background: var(--dshrl-inset);
  padding: 8px 11px;
  min-width: 0;
}
.dshrl-stat-label { font-size: 10.5px; color: var(--dshrl-ink-3); letter-spacing: .3px; }
.dshrl-stat-value {
  margin-top: 2px;
  font-size: 13px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dshrl-stat-value.is-mono { font-family: var(--dshrl-mono); font-size: 12.5px; font-weight: 500; }

/* 总览底部：端口编辑 + 自动启动开关，两边分列 */
.dshrl-hero-foot {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding-top: 10px;
  margin-top: 13px;
  border-top: 1px solid var(--dshrl-line);
}
.dshrl-foot-group { display: flex; align-items: center; gap: 7px; min-width: 0; }
.dshrl-foot-group.is-right { margin-left: auto; }
.dshrl-foot-label { font-size: 11.5px; color: var(--dshrl-ink-3); }

/* ── 按钮 ─────────────────────────────────────────────────────────────── */

.dshrl-btn {
  appearance: none;
  border: 1px solid var(--dshrl-line-2);
  background: var(--dshrl-bg-3);
  color: var(--dshrl-ink-1);
  border-radius: 9px;
  padding: 7px 13px;
  font-size: 12.5px;
  font-family: inherit;
  cursor: pointer;
  transition: background .14s, border-color .14s, opacity .14s, transform .06s;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.dshrl-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, #34343c); }
.dshrl-btn:active:not(:disabled) { transform: translateY(1px); }
.dshrl-btn:disabled { opacity: .45; cursor: default; }
.dshrl-btn-primary {
  background: var(--dshrl-brand);
  border-color: transparent;
  color: #fff;
  font-weight: 500;
  box-shadow: 0 6px 16px color-mix(in srgb, var(--dshrl-brand) 28%, transparent);
}
.dshrl-btn-primary:hover:not(:disabled) { filter: brightness(1.08); background: var(--dshrl-brand); }
.dshrl-btn-danger { color: var(--dshrl-err); border-color: color-mix(in srgb, var(--dshrl-err) 38%, transparent); }
.dshrl-btn-sm { padding: 4px 9px; font-size: 11.5px; border-radius: 7px; }
.dshrl-btn-ghost { background: none; border-color: transparent; color: var(--dsw-alias-link, #7aa2ff); padding: 4px 6px; }
.dshrl-btn-ghost:hover:not(:disabled) { background: color-mix(in srgb, currentColor 12%, transparent); }

/* 小转圈：隧道申请域名时用 */
.dshrl-spin {
  width: 12px; height: 12px;
  border-radius: 50%;
  border: 1.6px solid color-mix(in srgb, currentColor 28%, transparent);
  border-top-color: currentColor;
  animation: dshrl-turn .8s linear infinite;
  flex: none;
}
@keyframes dshrl-turn { to { transform: rotate(360deg) } }

/* ── 接入方式卡片 ─────────────────────────────────────────────────────── */

.dshrl-entry { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 14px; align-items: start; }
@media (max-width: 560px) { .dshrl-entry { grid-template-columns: minmax(0, 1fr); } }

.dshrl-qr {
  width: 124px;
  padding: 7px;
  background: #fff;
  border-radius: 12px;
  display: grid;
  place-items: center;
  box-shadow: 0 2px 10px rgba(0, 0, 0, .12);
}
.dshrl-qr svg { display: block; width: 110px; height: 110px; }
.dshrl-qr-ph {
  width: 124px;
  height: 124px;
  border: 1px dashed var(--dshrl-line-2);
  border-radius: 12px;
  display: grid;
  place-items: center;
  text-align: center;
  color: var(--dshrl-ink-3);
  font-size: 11.5px;
  padding: 10px;
  box-sizing: border-box;
  background: var(--dshrl-inset);
}

.dshrl-entry-body { min-width: 0; display: flex; flex-direction: column; gap: 8px; }
.dshrl-entry-line { display: flex; align-items: center; gap: 8px; min-width: 0; flex-wrap: wrap; }
.dshrl-entry-state {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--dshrl-ink-3);
}
.dshrl-entry-state.is-on { color: var(--dshrl-ok); }
.dshrl-entry-state.is-err { color: var(--dshrl-err); }
.dshrl-entry-note { font-size: 11.5px; color: var(--dshrl-ink-3); line-height: 1.5; }
.dshrl-entry-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }

.dshrl-link {
  display: flex;
  align-items: center;
  gap: 8px;
  border: 1px solid var(--dshrl-line);
  border-radius: 9px;
  background: var(--dshrl-inset);
  padding: 5px 6px 5px 10px;
  min-width: 0;
}
.dshrl-link-text {
  flex: 1;
  min-width: 0;
  font-family: var(--dshrl-mono);
  font-size: 11px;
  color: var(--dshrl-ink-2);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dshrl-select {
  /* 保留系统箭头：这一项是「多网卡里选一块」，没有箭头就看不出可点。 */
  background: var(--dshrl-inset);
  border: 1px solid var(--dshrl-line);
  border-radius: 8px;
  color: var(--dshrl-ink-2);
  font-family: var(--dshrl-mono);
  font-size: 11.5px;
  padding: 5px 8px;
  outline: none;
  max-width: 100%;
}
.dshrl-select:focus { border-color: var(--dshrl-brand); }

/* ── 配对码 ───────────────────────────────────────────────────────────── */

.dshrl-code-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.dshrl-code-big {
  font-family: var(--dshrl-mono);
  font-size: 26px;
  font-weight: 600;
  letter-spacing: 4px;
  color: var(--dshrl-ink-1);
  line-height: 1.1;
}
.dshrl-code-big.is-muted { color: var(--dshrl-ink-3); font-size: 14px; letter-spacing: 0; font-weight: 400; }

/* ── 设备 ─────────────────────────────────────────────────────────────── */

.dshrl-devs { display: flex; flex-direction: column; gap: 2px; }
.dshrl-dev {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 9px 8px;
  border-radius: 11px;
  min-width: 0;
  transition: background .14s;
}
.dshrl-dev:hover { background: var(--dshrl-inset); }
.dshrl-dev-avatar {
  width: 32px; height: 32px;
  border-radius: 10px;
  flex: none;
  display: grid; place-items: center;
  background: var(--dshrl-inset);
  color: var(--dshrl-ink-3);
}
.dshrl-dev.is-live .dshrl-dev-avatar {
  background: color-mix(in srgb, var(--dshrl-ok) 16%, transparent);
  color: var(--dshrl-ok);
}
.dshrl-dev-main { flex: 1; min-width: 0; }
.dshrl-dev-name {
  font-size: 12.5px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.dshrl-dev-name span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dshrl-dev-meta {
  font-size: 11px;
  color: var(--dshrl-ink-3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dshrl-badge {
  flex: none;
  font-size: 10.5px;
  padding: 1px 7px;
  border-radius: 5px;
  background: var(--dshrl-bg-3);
  color: var(--dshrl-ink-3);
  white-space: nowrap;
}
.dshrl-badge.is-live {
  background: color-mix(in srgb, var(--dshrl-ok) 16%, transparent);
  color: var(--dshrl-ok);
}

/* ── 日志 ─────────────────────────────────────────────────────────────── */

.dshrl-events { display: flex; flex-direction: column; gap: 2px; max-height: 208px; overflow: auto; }
.dshrl-event {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-size: 11.5px;
  min-width: 0;
  padding: 3px 0;
}
.dshrl-event-dot {
  flex: none;
  width: 5px; height: 5px;
  border-radius: 50%;
  background: var(--dshrl-ink-3);
  opacity: .6;
  transform: translateY(-2px);
}
.dshrl-event-dot.is-warn { background: var(--dshrl-warn); opacity: 1; }
.dshrl-event-dot.is-error { background: var(--dshrl-err); opacity: 1; }
.dshrl-event-time { flex: none; color: var(--dshrl-ink-3); font-family: var(--dshrl-mono); font-size: 10.5px; }
.dshrl-event-text { min-width: 0; word-break: break-word; color: var(--dshrl-ink-2); }
.dshrl-event-text.is-warn { color: color-mix(in srgb, var(--dshrl-warn) 80%, var(--dshrl-ink-1)); }
.dshrl-event-text.is-error { color: color-mix(in srgb, var(--dshrl-err) 82%, var(--dshrl-ink-1)); }

/* ── 表单 / 开关 ──────────────────────────────────────────────────────── */

.dshrl-rows { display: flex; flex-direction: column; }
.dshrl-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 0;
  border-top: 1px solid var(--dshrl-line);
  min-width: 0;
}
.dshrl-row:first-child { border-top: none; }
.dshrl-row-label { color: var(--dshrl-ink-3); font-size: 12px; flex: none; }
.dshrl-row-value {
  margin-left: auto;
  color: var(--dshrl-ink-2);
  font-size: 12px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dshrl-mono { font-family: var(--dshrl-mono); }
.dshrl-ok { color: var(--dshrl-ok); }
.dshrl-bad { color: var(--dshrl-err); }
.dshrl-warn { color: var(--dshrl-warn); }

.dshrl-field { display: flex; gap: 7px; align-items: center; min-width: 0; }
.dshrl-input {
  flex: 1;
  min-width: 0;
  appearance: none;
  background: var(--dshrl-inset);
  border: 1px solid var(--dshrl-line);
  border-radius: 8px;
  color: var(--dshrl-ink-1);
  font-family: var(--dshrl-mono);
  font-size: 12px;
  padding: 6px 9px;
  outline: none;
  transition: border-color .14s;
}
.dshrl-input:focus { border-color: var(--dshrl-brand); }
.dshrl-input.is-narrow { max-width: 92px; }

.dshrl-switch {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-top: 10px;
  margin-top: 11px;
  border-top: 1px solid var(--dshrl-line);
}
.dshrl-switch-text { flex: 1; min-width: 0; font-size: 12px; }
.dshrl-switch-desc { font-size: 11px; color: var(--dshrl-ink-3); }
.dshrl-toggle {
  position: relative;
  flex: none;
  width: 38px; height: 21px;
  border-radius: 999px;
  border: 1px solid var(--dshrl-line-2);
  background: var(--dshrl-bg-1);
  cursor: pointer;
  transition: background .16s, border-color .16s;
  padding: 0;
}
.dshrl-toggle::after {
  content: '';
  position: absolute;
  top: 2px; left: 2px;
  width: 15px; height: 15px;
  border-radius: 50%;
  background: var(--dshrl-ink-3);
  transition: transform .16s, background .16s;
}
.dshrl-toggle.is-on {
  background: color-mix(in srgb, var(--dshrl-accent) 26%, transparent);
  border-color: color-mix(in srgb, var(--dshrl-accent) 70%, transparent);
}
.dshrl-toggle.is-on::after { transform: translateX(17px); background: var(--dshrl-accent); }
.dshrl-toggle:disabled { opacity: .5; cursor: default; }

/* ── 提示 / 空态 / toast ──────────────────────────────────────────────── */

.dshrl-banner {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-bottom: 13px;
  padding: 9px 12px;
  border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--dshrl-err) 34%, transparent);
  background: color-mix(in srgb, var(--dshrl-err) 9%, transparent);
  font-size: 12.5px;
}
.dshrl-banner-warn {
  border-color: color-mix(in srgb, var(--dshrl-warn) 34%, transparent);
  background: color-mix(in srgb, var(--dshrl-warn) 9%, transparent);
}
.dshrl-banner-text { flex: 1; min-width: 0; }

.dshrl-empty {
  padding: 16px 8px 10px;
  text-align: center;
  color: var(--dshrl-ink-3);
  font-size: 12px;
}

.dshrl-toast {
  position: fixed;
  left: 50%;
  bottom: 28px;
  transform: translateX(-50%);
  background: var(--dshrl-bg-3);
  border: 1px solid var(--dshrl-line-2);
  color: var(--dshrl-ink-1);
  border-radius: 9px;
  padding: 8px 15px;
  font-size: 12.5px;
  z-index: 9999;
  box-shadow: 0 10px 28px rgba(0, 0, 0, .3);
  animation: dshrl-rise .16s ease-out;
}
`;
function installStyles() {
  const existing = document.getElementById(STYLE_ID);
  if (existing) existing.remove();
  const el2 = document.createElement("style");
  el2.id = STYLE_ID;
  el2.dataset.dshRemoteLink = "1";
  el2.textContent = CSS;
  document.head.appendChild(el2);
  return () => {
    el2.remove();
  };
}

// src/client/index.js
var h = React.createElement;
var PANEL_ID = "remote-link";
var SIDEBAR_ORDER = 900;
function el(tag, cls, args) {
  let kids = args;
  let props = { className: cls };
  const first = kids[0];
  if (kids.length > 0 && first && typeof first === "object" && !Array.isArray(first) && first.$$typeof === void 0) {
    props = { className: cls, ...first };
    kids = kids.slice(1);
  }
  return h(tag, props, ...kids);
}
var div = (cls, ...kids) => el("div", cls, kids);
var span = (cls, ...kids) => el("span", cls, kids);
function btn(cls, props, ...kids) {
  return h("button", { type: "button", className: cls, ...props }, ...kids);
}
function ago(ts) {
  if (!ts) return "—";
  const diff = Date.now() - ts;
  if (diff < 15e3) return "刚刚";
  if (diff < 6e4) return `${Math.floor(diff / 1e3)} 秒前`;
  if (diff < 36e5) return `${Math.floor(diff / 6e4)} 分钟前`;
  if (diff < 864e5) return `${Math.floor(diff / 36e5)} 小时前`;
  return `${Math.floor(diff / 864e5)} 天前`;
}
function clock(ts) {
  try {
    return new Date(ts).toLocaleTimeString("zh-CN", { hour12: false });
  } catch {
    return "--:--";
  }
}
function duration(ms) {
  if (!ms || ms < 0) return "—";
  const s = Math.floor(ms / 1e3);
  if (s < 60) return `${s} 秒`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} 分${s % 60 ? ` ${s % 60} 秒` : ""}`;
  return `${Math.floor(m / 60)} 小时 ${m % 60} 分`;
}
function shortUA(ua) {
  if (!ua) return "未知设备";
  const device = /iPhone/i.test(ua) ? "iPhone" : /iPad/i.test(ua) ? "iPad" : /Android/i.test(ua) ? "Android" : /Windows/i.test(ua) ? "Windows" : /Macintosh|Mac OS X/i.test(ua) ? "Mac" : /Linux/i.test(ua) ? "Linux" : "未知设备";
  const browser = /Edg\//i.test(ua) ? "Edge" : /Chrome\//i.test(ua) && !/Chromium/i.test(ua) ? "Chrome" : /Firefox\//i.test(ua) ? "Firefox" : /Safari\//i.test(ua) ? "Safari" : "";
  return browser ? `${device} · ${browser}` : device;
}
function isMobileUA(ua) {
  return /iPhone|iPad|Android|Mobile|HarmonyOS/i.test(ua || "");
}
function groupCode(code) {
  if (!code) return "";
  return code.length === 8 ? `${code.slice(0, 4)} ${code.slice(4)}` : code;
}
function hostOf(url) {
  if (!url) return "";
  try {
    return new URL(url).host;
  } catch {
    return String(url).replace(/^https?:\/\//, "").split("/")[0];
  }
}
async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  if (!ok) throw new Error("浏览器拒绝了复制");
}
function RemoteLinkIcon({ size = 16 } = {}) {
  return h(
    "svg",
    { width: size, height: size, viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" },
    h("rect", { x: 1.2, y: 2.4, width: 10.4, height: 7.4, rx: 1.4, stroke: "currentColor", strokeWidth: 1.25 }),
    h("path", { d: "M4.4 12.2h4.2", stroke: "currentColor", strokeWidth: 1.25, strokeLinecap: "round" }),
    h("rect", {
      x: 10.4,
      y: 7.6,
      width: 4.4,
      height: 6.6,
      rx: 1.2,
      fill: "var(--dsw-alias-bg-layer-1, #17171a)",
      stroke: "currentColor",
      strokeWidth: 1.25
    }),
    h("path", { d: "M11.9 12.6h1.4", stroke: "currentColor", strokeWidth: 1.1, strokeLinecap: "round" })
  );
}
function PhoneIcon({ size = 22 }) {
  return h(
    "svg",
    { width: size, height: size, viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true" },
    h("rect", { x: 6.5, y: 2.5, width: 11, height: 19, rx: 2.6, stroke: "currentColor", strokeWidth: 1.6 }),
    h("path", { d: "M10.5 18.6h3", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" })
  );
}
function PcIcon({ size = 22 }) {
  return h(
    "svg",
    { width: size, height: size, viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true" },
    h("rect", { x: 2.6, y: 4.2, width: 18.8, height: 11.6, rx: 2, stroke: "currentColor", strokeWidth: 1.6 }),
    h("path", { d: "M8.6 20.2h6.8M12 15.8v4.4", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" })
  );
}
function ShieldIcon({ size = 13 }) {
  return h(
    "svg",
    { width: size, height: size, viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" },
    h("path", {
      d: "M8 1.8 13 3.6v4.1c0 3-2.1 5.4-5 6.5-2.9-1.1-5-3.5-5-6.5V3.6L8 1.8Z",
      stroke: "currentColor",
      strokeWidth: 1.2,
      strokeLinejoin: "round"
    }),
    h("path", { d: "M5.9 8.1 7.5 9.7l2.9-3", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round", strokeLinejoin: "round" })
  );
}
function Card({ title, hint, hero }, ...children) {
  return div(
    `dshrl-card ${hero ? "is-hero" : ""}`,
    title ? div("dshrl-card-head", span("dshrl-card-title", title), hint ? span("dshrl-card-hint", hint) : null) : null,
    ...children
  );
}
function Row({ label, children, valueClass }) {
  return div(
    "dshrl-row",
    span("dshrl-row-label", label),
    h("span", { className: `dshrl-row-value ${valueClass || ""}` }, children)
  );
}
function Stat({ label, value, mono }) {
  return div("dshrl-stat", div("dshrl-stat-label", label), div(`dshrl-stat-value ${mono ? "is-mono" : ""}`, value));
}
function Toggle({ on, onChange, disabled }) {
  return h("button", {
    type: "button",
    className: `dshrl-toggle ${on ? "is-on" : ""}`,
    role: "switch",
    "aria-checked": on ? "true" : "false",
    disabled,
    onClick: () => onChange(!on)
  });
}
function LinkBar({ text, onCopy, placeholder }) {
  return div(
    "dshrl-link",
    span("dshrl-link-text", text || placeholder || "待生成"),
    text ? btn("dshrl-btn dshrl-btn-sm", { onClick: () => onCopy(text), title: "复制连接串" }, "复制") : null
  );
}
function QrBox({ qr, placeholder }) {
  if (!qr) return div("dshrl-qr-ph", placeholder || "待生成");
  return div(
    "dshrl-qr",
    h(
      "svg",
      {
        viewBox: `0 0 ${qr.n} ${qr.n}`,
        shapeRendering: "crispEdges",
        role: "img",
        "aria-label": "配对二维码"
      },
      h("rect", { width: qr.n, height: qr.n, fill: "#fff" }),
      h("path", { d: qr.d, fill: "#000" })
    )
  );
}
function Topo({ running, lan, publicNet, liveCount, authority }) {
  const lanOn = running && Boolean(lan?.link);
  const pubOn = Boolean(publicNet?.link);
  const row = (tag, on, isPub, value) => div(
    `dshrl-linkrow ${on ? "is-on" : ""} ${isPub ? "is-pub" : ""}`,
    span("dshrl-linkrow-tag", tag),
    div("dshrl-line"),
    span(`dshrl-linkrow-val ${on ? "is-on" : ""}`, value)
  );
  return div(
    "dshrl-topo",
    div(
      "dshrl-node",
      div(`dshrl-node-icon ${liveCount > 0 ? "is-on" : ""}`, h(PhoneIcon)),
      div("dshrl-node-name", "手机"),
      div("dshrl-node-sub", liveCount > 0 ? `${liveCount} 台在线` : "未连接")
    ),
    div(
      "dshrl-links",
      row("局域网", lanOn, false, lanOn ? `${lan.host || ""}` : "未开启"),
      row("公网", pubOn, true, pubOn ? hostOf(publicNet.link) : "未开启")
    ),
    div(
      "dshrl-node",
      div(`dshrl-node-icon ${running ? "is-on" : ""}`, h(PcIcon)),
      div("dshrl-node-name", "这台电脑"),
      div("dshrl-node-sub", authority || "—")
    )
  );
}
function RemoteLinkPanel({ rpcCall }) {
  const rpcRef = React.useRef(rpcCall);
  rpcRef.current = rpcCall;
  const [data, setData] = React.useState(null);
  const [error, setError] = React.useState(null);
  const [busy, setBusy] = React.useState(null);
  const [toast, setToast] = React.useState(null);
  const [portDraft, setPortDraft] = React.useState("");
  const [tokenDraft, setTokenDraft] = React.useState("");
  const [publicDraft, setPublicDraft] = React.useState("");
  const [cfDraft, setCfDraft] = React.useState("");
  const [manualOpen, setManualOpen] = React.useState(false);
  const [advanced, setAdvanced] = React.useState(false);
  const showToast = React.useCallback((text) => {
    setToast(text);
  }, []);
  React.useEffect(() => {
    if (!toast) return void 0;
    const timer = setTimeout(() => setToast(null), 1900);
    return () => clearTimeout(timer);
  }, [toast]);
  React.useEffect(() => {
    let alive = true;
    let timer = 0;
    const tick = async () => {
      if (document.visibilityState === "visible") {
        try {
          const next = await rpcRef.current("status");
          if (alive) {
            setData(next);
            setError(null);
          }
        } catch (e) {
          if (alive) setError(String(e?.message ?? e));
        }
      }
      if (alive) timer = setTimeout(tick, 3e3);
    };
    tick();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, []);
  const run = React.useCallback(
    async (action, payload, successText) => {
      setBusy(action);
      try {
        const next = await rpcRef.current(action, payload);
        if (next) setData(next);
        setError(null);
        if (successText) showToast(successText);
      } catch (e) {
        setError(String(e?.message ?? e));
      } finally {
        setBusy(null);
      }
    },
    [showToast]
  );
  const onCopy = async (text) => {
    try {
      await copyText(text);
      showToast("连接串已复制");
    } catch (e) {
      showToast(`复制失败：${String(e?.message ?? e)}`);
    }
  };
  const loading = data === null;
  const running = Boolean(data?.running);
  const upstreamOk = data?.upstream?.ok;
  const devices = data?.devices ?? [];
  const liveCount = devices.filter((d) => d.live > 0).length;
  const net = data?.net || {};
  const lanNet = net.lan || { link: data?.link || "", host: data?.lan?.[0]?.address || "", addresses: data?.lan || [] };
  const pub = net.public || { link: "", mode: "none", state: "idle", error: "", auto: false };
  const cf = net.cloudflared || { installed: false, version: "", path: "" };
  const lanLink = running ? lanNet.link : "";
  const pubLink = pub.link || "";
  const tunnelState = pub.state || "idle";
  const lanQr = React.useMemo(() => lanLink ? { d: qrPath(lanLink), n: qrSize(lanLink) } : null, [lanLink]);
  const pubQr = React.useMemo(() => pubLink ? { d: qrPath(pubLink), n: qrSize(pubLink) } : null, [pubLink]);
  const statusText = loading ? "读取中" : running ? upstreamOk === false ? "上游未就绪" : "运行中" : "已停止";
  const statusClass = loading ? "is-off" : running ? upstreamOk === false ? "is-err" : "is-on" : "is-off";
  const publicPill = loading ? "公网状态读取中" : pubLink ? "公网已开启" : "仅局域网";
  const heroTitle = loading ? "正在读取接入状态…" : running ? pubLink ? "手机可以连进来了" : "局域网已就绪" : "接入服务未启动";
  const heroDesc = loading ? "正在向本机接入服务查询状态，稍等一下。" : running ? `局域网 ${lanNet.host || "—"}:${data?.port ?? ""}${pubLink ? ` · 公网 ${hostOf(pubLink)}` : " · 公网未开启"}` : "启动后手机会从下面两个入口之一进来；DSH 本体仍然只监听本机回环。";
  const addresses = lanNet.addresses ?? [];
  return div(
    "dshrl-root",
    // ── 页头 ──
    div(
      "dshrl-head",
      div(
        "dshrl-head-main",
        h("h1", { className: "dshrl-title" }, "远程接入"),
        h(
          "p",
          { className: "dshrl-sub" },
          "同一 WiFi 走局域网，跨网络走公网隧道。两条路共用一份配对码，DSH 本体始终只听本机回环。"
        )
      ),
      div(
        "dshrl-head-pills",
        div("dshrl-pill", span(`dshrl-dot ${statusClass}`), statusText),
        div(`dshrl-pill ${pubLink ? "is-accent" : ""}`, span(`dshrl-dot ${pubLink ? "is-on" : ""}`), publicPill)
      )
    ),
    // ── 错误横幅 ──
    error ? div(
      "dshrl-banner",
      h("span", null, "⚠"),
      div("dshrl-banner-text", error),
      btn("dshrl-btn dshrl-btn-sm dshrl-btn-ghost", { onClick: () => setError(null) }, "知道了")
    ) : null,
    // ── 上游没起来时的提示 ──
    data && running && upstreamOk === false ? div(
      "dshrl-banner dshrl-banner-warn",
      h("span", null, "!"),
      div("dshrl-banner-text", "上游 DSH webServer 探测不到，手机打开会报 502。请确认 DSH 仍在运行。")
    ) : null,
    // ═══ 连接总览 ═══
    Card(
      {
        hero: true,
        hint: running && pub.startedAt ? `公网已运行 ${duration(Date.now() - pub.startedAt)}` : void 0,
        title: "连接总览"
      },
      div(
        "dshrl-hero-head",
        div(
          "dshrl-hero-text",
          div("dshrl-hero-title", heroTitle),
          div("dshrl-hero-desc", heroDesc)
        ),
        running ? btn(
          "dshrl-btn dshrl-btn-danger",
          { disabled: busy === "stop", onClick: () => run("stop", {}, "已停止") },
          busy === "stop" ? "停止中…" : "停止接入"
        ) : btn(
          "dshrl-btn dshrl-btn-primary",
          { disabled: busy === "start", onClick: () => run("start", {}, "已启动") },
          busy === "start" ? "启动中…" : "启动接入"
        )
      ),
      h(Topo, {
        running,
        lan: lanNet,
        publicNet: pub,
        liveCount,
        authority: data?.upstream?.authority || ""
      }),
      div(
        "dshrl-stats",
        h(Stat, { label: "对外端口", value: data?.port ?? "—", mono: true }),
        h(Stat, {
          label: "上游 DSH",
          value: upstreamOk ? "可达" : running ? "不可达" : "待启动"
        }),
        h(Stat, { label: "在线设备", value: `${liveCount} 台` }),
        h(Stat, {
          label: "公网通道",
          value: pubLink ? pub.mode === "manual" ? "固定域名" : "隧道" : "未开启"
        })
      ),
      // 端口 + 自动启动
      div(
        "dshrl-hero-foot",
        div(
          "dshrl-foot-group",
          span("dshrl-foot-label", "对外端口"),
          h("input", {
            className: "dshrl-input is-narrow",
            value: portDraft || String(data?.port ?? ""),
            inputMode: "numeric",
            onChange: (e) => setPortDraft(e.target.value.replace(/[^\d]/g, "")),
            placeholder: String(data?.port ?? ""),
            "aria-label": "接入服务端口",
            title: "对外端口（1024–65535），改完点保存"
          }),
          btn(
            "dshrl-btn dshrl-btn-sm",
            {
              disabled: busy === "setPort" || !portDraft || portDraft === String(data?.port ?? ""),
              onClick: () => {
                run("setPort", { port: Number(portDraft) }, "端口已更新");
                setPortDraft("");
              }
            },
            "保存"
          )
        ),
        div(
          "dshrl-foot-group is-right",
          span("dshrl-foot-label", "DSH 启动时自动开启"),
          h(Toggle, {
            on: Boolean(data?.autoStart),
            disabled: busy === "setAutoStart",
            onChange: (next) => run("setAutoStart", { enabled: next })
          })
        )
      )
    ),
    // ═══ 两个入口 ═══
    div(
      "dshrl-grid-2",
      // ── 局域网 ──
      Card(
        {
          title: "局域网 · 同一个 WiFi",
          hint: addresses.length > 1 ? `${addresses.length} 块网卡` : "推荐"
        },
        div(
          "dshrl-entry",
          h(QrBox, { qr: lanQr, placeholder: running ? "局域网地址生成中" : "启动后显示" }),
          div(
            "dshrl-entry-body",
            div(
              "dshrl-entry-line",
              span(`dshrl-entry-state ${lanLink ? "is-on" : ""}`, span(`dshrl-dot ${lanLink ? "is-on" : ""}`), lanLink ? "可以扫码了" : running ? "等待配对码" : "未启动")
            ),
            h(LinkBar, { text: lanLink, onCopy, placeholder: "启动接入服务后生成" }),
            addresses.length > 1 ? div(
              "dshrl-entry-line",
              span("dshrl-entry-state", "出口网卡"),
              h(
                "select",
                {
                  className: "dshrl-select",
                  value: lanNet.host || "",
                  onChange: (e) => run("setLanHost", { host: e.target.value }),
                  "aria-label": "选择局域网出口地址"
                },
                ...addresses.map((a) => h("option", { key: a.address, value: a.address }, `${a.address} · ${a.iface}`))
              )
            ) : null,
            div(
              "dshrl-entry-note",
              "手机和电脑连同一个 WiFi（或都连同一个热点）。这条路不经过任何第三方，延迟最低；换路由器后地址会变。"
            )
          )
        )
      ),
      // ── 公网 ──
      Card(
        {
          title: "公网 · 跨网络",
          hint: pubLink ? hostOf(pubLink) : cf.installed ? "cloudflared 已就绪" : "需要 cloudflared"
        },
        div(
          "dshrl-entry",
          h(QrBox, {
            qr: pubQr,
            placeholder: tunnelState === "starting" ? "正在申请域名…" : "未开启公网"
          }),
          div(
            "dshrl-entry-body",
            div(
              "dshrl-entry-line",
              tunnelState === "starting" ? span("dshrl-entry-state", h("span", { className: "dshrl-spin" }), "正在申请临时域名") : span(
                `dshrl-entry-state ${pubLink ? "is-on" : ""} ${pub.error ? "is-err" : ""}`,
                span(`dshrl-dot ${pubLink ? "is-on" : ""}`),
                pubLink ? pub.mode === "manual" ? "固定域名已配置" : "隧道已连接" : pub.error ? "隧道没有起来" : "未开启"
              )
            ),
            h(LinkBar, {
              text: pubLink,
              onCopy,
              placeholder: tunnelState === "starting" ? "Cloudflare 正在分配地址…" : "开启隧道后生成"
            }),
            div(
              "dshrl-entry-actions",
              !running ? span("dshrl-entry-note", "先启动接入服务") : tunnelState === "starting" ? btn("dshrl-btn dshrl-btn-sm", { onClick: () => run("stopTunnel", {}, "已取消") }, "取消") : pubLink && pub.mode === "tunnel" ? btn(
                "dshrl-btn dshrl-btn-sm dshrl-btn-danger",
                { disabled: busy === "stopTunnel", onClick: () => run("stopTunnel", {}, "隧道已关闭") },
                "关闭隧道"
              ) : btn(
                "dshrl-btn dshrl-btn-sm dshrl-btn-primary",
                {
                  disabled: !cf.installed || busy === "startTunnel",
                  onClick: () => run("startTunnel"),
                  title: cf.installed ? "通过 Cloudflare 申请一条临时隧道" : "没找到 cloudflared"
                },
                busy === "startTunnel" ? "申请中…" : "开启公网隧道"
              ),
              btn("dshrl-btn dshrl-btn-sm dshrl-btn-ghost", { onClick: () => setManualOpen((v) => !v) }, manualOpen ? "收起" : "用固定域名")
            ),
            pub.error ? div("dshrl-entry-note dshrl-bad", pub.error) : null,
            manualOpen ? div(
              null,
              div(
                "dshrl-field",
                { style: { marginTop: "2px" } },
                h("input", {
                  className: "dshrl-input",
                  value: publicDraft,
                  placeholder: pub.mode === "manual" ? pub.origin : "https://dsh.example.com",
                  onChange: (e) => setPublicDraft(e.target.value)
                }),
                btn(
                  "dshrl-btn dshrl-btn-sm",
                  {
                    disabled: busy === "setPublicUrl",
                    onClick: () => {
                      run("setPublicUrl", { url: publicDraft }, publicDraft ? "公网地址已保存" : "已清除公网地址");
                      setPublicDraft("");
                    }
                  },
                  "保存"
                )
              ),
              div(
                "dshrl-entry-note",
                { style: { marginTop: "5px" } },
                "具名隧道（cloudflared / ngrok / frp）已经指向本机端口的话，把它的 https 域名填这里，照样生成二维码。"
              )
            ) : div(
              "dshrl-entry-note",
              cf.installed ? `隧道地址每次重启都会变（临时域名）。cloudflared ${String(cf.version || "").split(/\s+/)[0]}` : "没找到 cloudflared：装一个就能一键开隧道，或用「固定域名」填自己的地址。"
            ),
            div(
              "dshrl-switch",
              div(
                "dshrl-switch-text",
                div(null, "随接入服务自动开公网"),
                div("dshrl-switch-desc", "启动接入时顺带申请一条隧道")
              ),
              h(Toggle, {
                on: Boolean(pub.auto),
                disabled: busy === "setAutoTunnel",
                onChange: (next) => run("setAutoTunnel", { enabled: next })
              })
            )
          )
        )
      )
    ),
    // ═══ 下半区 ═══
    div(
      "dshrl-grid",
      // ── 左：设备 + 配对码 ──
      div(
        "dshrl-col",
        Card(
          { title: "已连接设备", hint: devices.length ? `${liveCount} 台活跃 / ${devices.length} 台记录` : "" },
          devices.length === 0 ? div("dshrl-empty", running ? "还没有设备接入。手机打开上面的连接串就会出现在这里。" : "启动接入服务后再看。") : div(
            "dshrl-devs",
            ...devices.map(
              (d) => div(
                `dshrl-dev ${d.live > 0 ? "is-live" : ""}`,
                div("dshrl-dev-avatar", h(isMobileUA(d.ua) ? PhoneIcon : PcIcon, { size: 17 })),
                div(
                  "dshrl-dev-main",
                  div(
                    "dshrl-dev-name",
                    span(null, d.ip),
                    d.live > 0 ? span("dshrl-badge is-live", `${d.live} 条连接`) : span("dshrl-badge", "空闲")
                  ),
                  div("dshrl-dev-meta", `${shortUA(d.ua)} · 请求 ${d.requests} · 最后活跃 ${ago(d.lastSeen)}`)
                ),
                btn(
                  "dshrl-btn dshrl-btn-sm",
                  {
                    title: "只断开当前连接；浏览器通常会在几秒内自动重连",
                    disabled: busy === "kick",
                    onClick: () => run("kick", { key: d.key }, "已断开该设备的连接")
                  },
                  "断开"
                )
              )
            )
          )
        ),
        Card(
          { title: "配对码", hint: running ? "手机凭它换到访问凭证" : "启动后生成" },
          div(
            "dshrl-code-row",
            span(`dshrl-code-big ${running ? "" : "is-muted"}`, running ? groupCode(data?.code) : "尚未启动"),
            running ? btn(
              "dshrl-btn dshrl-btn-sm dshrl-btn-danger",
              {
                disabled: busy === "regenerate",
                onClick: () => {
                  if (!window.confirm("换一个配对码？已经连上的手机会全部断开，需要重新粘贴新连接串。")) return;
                  run("regenerate", {}, "配对码已更换");
                }
              },
              "换一个"
            ) : null,
            running ? span(
              "dshrl-entry-state",
              { style: { marginLeft: "auto" } },
              h(ShieldIcon),
              "局域网 + 公网共用"
            ) : null
          ),
          running ? div(
            "dshrl-entry-note",
            { style: { marginTop: "8px" } },
            "换码等于吊销所有已配对设备 —— 配对凭证是整站一个，不能只踢一台。"
          ) : null
        )
      ),
      // ── 右：日志 + 高级 ──
      div(
        "dshrl-col",
        Card(
          { title: "接入日志", hint: data?.events?.length ? `${data.events.length} 条` : "" },
          data?.events?.length ? div(
            "dshrl-events",
            ...data.events.map(
              (ev, i) => div(
                "dshrl-event",
                { key: `${ev.at}-${i}` },
                span(`dshrl-event-dot ${ev.level === "error" ? "is-error" : ev.level === "warn" ? "is-warn" : ""}`),
                span("dshrl-event-time", clock(ev.at)),
                span(
                  `dshrl-event-text ${ev.level === "error" ? "is-error" : ev.level === "warn" ? "is-warn" : ""}`,
                  ev.text
                )
              )
            )
          ) : div("dshrl-empty", "还没有事件。"),
          data?.events?.length ? div(
            "div",
            { style: { marginTop: "8px" } },
            btn("dshrl-btn dshrl-btn-sm dshrl-btn-ghost", { disabled: busy === "clearEvents", onClick: () => run("clearEvents") }, "清空")
          ) : null
        ),
        Card(
          { title: "高级" },
          advanced ? div(
            null,
            h(
              Row,
              { label: "鉴权方式" },
              data?.tokenSource === "launch" ? "本机 launch token（自动）" : data?.tokenSource === "manual" ? "手工填写" : "未取到 —— 手机会看到 401"
            ),
            h(Row, { label: "上游会话" }, data?.hasSession ? "已建立" : data?.hasToken ? "首次访问时自动换取" : "不可用"),
            h(Row, { label: "cloudflared" }, cf.installed ? cf.version || "已安装" : "未安装"),
            h(Row, { label: "插件版本" }, data?.version || "—"),
            h(Row, { label: "运行环境" }, data?.node || "—"),
            div(
              "dshrl-entry-note",
              { style: { marginTop: "10px" } },
              "鉴权是自动的：插件向 DSH 取本进程的 launch token，连接器用它换一个会话 cookie，手机侧全程看不到 token。只有自动取不到时才需要手工填。"
            ),
            div(
              "dshrl-field",
              { style: { marginTop: "7px" } },
              h("input", {
                className: "dshrl-input",
                value: tokenDraft,
                placeholder: data?.tokenSource === "manual" ? "已手工指定（留空改回自动）" : "自动获取中，通常不需要填",
                onChange: (e) => setTokenDraft(e.target.value)
              }),
              btn(
                "dshrl-btn dshrl-btn-sm",
                {
                  disabled: busy === "setToken",
                  onClick: () => {
                    run("setToken", { token: tokenDraft }, tokenDraft ? "token 已保存" : "token 已清除");
                    setTokenDraft("");
                  }
                },
                "保存"
              )
            ),
            div(
              "dshrl-field",
              { style: { marginTop: "7px" } },
              h("input", {
                className: "dshrl-input",
                value: cfDraft,
                placeholder: cf.path || "cloudflared 路径（留空自动探测）",
                onChange: (e) => setCfDraft(e.target.value)
              }),
              btn(
                "dshrl-btn dshrl-btn-sm",
                {
                  disabled: busy === "setCloudflaredPath",
                  onClick: () => {
                    run("setCloudflaredPath", { path: cfDraft }, "路径已保存");
                    setCfDraft("");
                  }
                },
                "保存"
              )
            )
          ) : btn("dshrl-btn dshrl-btn-sm", { onClick: () => setAdvanced(true) }, "展开")
        )
      )
    ),
    // ── toast ──
    toast ? div("dshrl-toast", toast) : null
  );
}
var name = "dsh-remote-link-client";
var inject = ["slots", "connection"];
function apply(ctx) {
  ctx.effect(() => installStyles(), "dsh-remote-link: 注入样式");
  const rpcCall = async (method, payload, signal) => {
    const raw = await ctx.connection.rpc.call("/api", "remote-link", { method, payload }, signal);
    if (raw?.ok === true) return raw.value;
    if (raw?.ok === false) {
      const err = new Error(raw.error?.message || "远程接入请求失败");
      err.code = raw.error?.code;
      throw err;
    }
    return raw;
  };
  ctx.slots.inject(
    "main",
    () => ctx.slots.register(
      {
        name: "main",
        key: PANEL_ID,
        inject: () => ({ rpcCall })
      },
      RemoteLinkPanel
    )
  );
  ctx.slots.inject(
    "sidebar.panellist",
    () => ctx.slots.register(
      {
        name: "sidebar.panellist",
        id: PANEL_ID,
        order: SIDEBAR_ORDER,
        label: () => "远程接入"
      },
      RemoteLinkIcon
    )
  );
}

    return module.exports;
  }
});
