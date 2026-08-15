// Canvas 渲染器 —— 自实现的高性能表格渲染引擎
// 核心思路：跳过 DOM，直接在 Canvas 上绘制每一行，避免 DOM 重排重绘
// Canvas 是 sticky 定位始终在可视区顶部，所以行始终从 HEADER_HEIGHT 开始绘制

const HEADER_HEIGHT = 36;
const ROW_HEIGHT = 32;
const PADDING_X = 10;
const FONT = '13px "Microsoft YaHei", sans-serif';
const HEADER_BG = "#f0f2f5";
const HEADER_BORDER = "#d9d9d9";
const ROW_BG_EVEN = "#ffffff";
const ROW_BG_ODD = "#fafbfc";
const ROW_BORDER = "#f0f0f0";
const SELECTED_BG = "#e6f4ff";
const TEXT_COLOR = "#333333";
const HEADER_TEXT = "#555555";

export class CanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.dpr = window.devicePixelRatio || 1;
    this.columns = [];
    this.visibleRows = [];
    this.startIndex = 0;
    this.selectedCell = null;
    this.sortKey = null;
    this.sortDir = null;
  }

  setSize(w, h) {
    this.w = w;
    this.h = h;
    this.canvas.width = w * this.dpr;
    this.canvas.height = h * this.dpr;
    this.canvas.style.width = w + "px";
    this.canvas.style.height = h + "px";
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  getColumnXOffsets() {
    let x = 0;
    return this.columns.map(c => {
      const ox = x;
      x += c.width;
      return { ...c, x: ox };
    });
  }

  render({ columns, visibleRows, startIndex, selectedCell, sortKey, sortDir }) {
    this.columns = columns;
    this.visibleRows = visibleRows;
    this.startIndex = startIndex;
    this.selectedCell = selectedCell;
    this.sortKey = sortKey;
    this.sortDir = sortDir;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    this.drawHeader(ctx);
    this.drawRows(ctx);
  }

  drawHeader(ctx) {
    const offsets = this.getColumnXOffsets();
    ctx.fillStyle = HEADER_BG;
    ctx.fillRect(0, 0, this.w, HEADER_HEIGHT);

    ctx.font = 'bold 13px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = HEADER_TEXT;
    ctx.textBaseline = "middle";

    for (const col of offsets) {
      let label = col.label;
      if (this.sortKey === col.key && col.sortable) {
        label += this.sortDir === "asc" ? " ▲" : " ▼";
      }
      ctx.fillText(label, col.x + PADDING_X, HEADER_HEIGHT / 2);
    }

    // 列分隔线
    ctx.strokeStyle = HEADER_BORDER;
    ctx.lineWidth = 1;
    for (const col of offsets) {
      ctx.beginPath();
      ctx.moveTo(col.x + col.width, 0);
      ctx.lineTo(col.x + col.width, HEADER_HEIGHT);
      ctx.stroke();
    }

    // 底部分隔线
    ctx.beginPath();
    ctx.moveTo(0, HEADER_HEIGHT);
    ctx.lineTo(this.w, HEADER_HEIGHT);
    ctx.stroke();
  }

  drawRows(ctx) {
    const offsets = this.getColumnXOffsets();
    ctx.font = FONT;
    ctx.textBaseline = "middle";
    ctx.fillStyle = TEXT_COLOR;

    for (let i = 0; i < this.visibleRows.length; i++) {
      const row = this.visibleRows[i];
      const actualIndex = this.startIndex + i;
      // Canvas 是 sticky 定位，始终在可视区顶部 → 行始终从 HEADER_HEIGHT 开始画
      const y = HEADER_HEIGHT + i * ROW_HEIGHT;

      let bg = actualIndex % 2 === 0 ? ROW_BG_EVEN : ROW_BG_ODD;
      if (this.selectedCell && this.selectedCell.row === actualIndex) {
        bg = SELECTED_BG;
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, y, this.w, ROW_HEIGHT);

      // 行底部分隔线
      ctx.strokeStyle = ROW_BORDER;
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(0, y + ROW_HEIGHT);
      ctx.lineTo(this.w, y + ROW_HEIGHT);
      ctx.stroke();

      // 列分隔线
      ctx.strokeStyle = ROW_BORDER;
      ctx.lineWidth = 0.5;
      for (const col of offsets) {
        ctx.beginPath();
        ctx.moveTo(col.x + col.width, y);
        ctx.lineTo(col.x + col.width, y + ROW_HEIGHT);
        ctx.stroke();
      }

      // 绘制每个单元格
      ctx.fillStyle = TEXT_COLOR;
      for (const col of offsets) {
        const val = row[col.key] != null ? String(row[col.key]) : "";
        const maxW = col.width - PADDING_X * 2;
        let text = val;
        if (ctx.measureText(text).width > maxW) {
          while (text.length > 0 && ctx.measureText(text + "...").width > maxW) {
            text = text.slice(0, -1);
          }
          text += "...";
        }
        ctx.fillText(text, col.x + PADDING_X, y + ROW_HEIGHT / 2);
      }
    }
  }

  hitTest(x, y) {
    if (y < HEADER_HEIGHT) {
      const offsets = this.getColumnXOffsets();
      for (const col of offsets) {
        if (x >= col.x && x <= col.x + col.width && col.sortable) {
          return { type: "header", column: col.key };
        }
      }
      return { type: "header", column: null };
    }

    // y 是相对于 Canvas 的坐标，Canvas 顶部是 HEADER，行从 HEADER_HEIGHT 开始
    const relY = y - HEADER_HEIGHT;
    const rowIdx = this.startIndex + Math.floor(relY / ROW_HEIGHT);
    if (rowIdx >= this.startIndex + this.visibleRows.length) return { type: "row", row: -1, column: null };

    const offsets = this.getColumnXOffsets();
    let col = null;
    for (const c of offsets) {
      if (x >= c.x && x <= c.x + c.width) { col = c.key; break; }
    }
    return { type: "cell", row: rowIdx, column: col };
  }
}

export { HEADER_HEIGHT, ROW_HEIGHT };