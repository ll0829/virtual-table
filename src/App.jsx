import { useRef, useEffect, useState, useCallback, useMemo } from "react";
import { CanvasRenderer, HEADER_HEIGHT, ROW_HEIGHT } from "./components/CanvasRenderer";
import { COLUMNS, generateData, sortData, filterData } from "./utils/data";

// ==================== 虚拟滚动核心 ====================
// 固定行高 + overscan，O(1) 渲染，与总数据量无关

function useVirtualScroll(totalRows, rowHeight, containerHeight, overscan = 8) {
  const [scrollTop, setScrollTop] = useState(0);

  const range = useMemo(() => {
    const start = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
    const end = Math.min(totalRows, Math.ceil((scrollTop + containerHeight) / rowHeight) + overscan);
    return { start, end };
  }, [scrollTop, totalRows, rowHeight, containerHeight, overscan]);

  return { ...range, scrollTop, setScrollTop };
}

// ==================== 主组件 ====================
export default function App() {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);
  const inputRef = useRef(null);
  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 });
  const [rawData] = useState(() => generateData(100000));
  const [filterText, setFilterText] = useState("");
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState("asc");
  const [editCell, setEditCell] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [data, setData] = useState(rawData);

  const processedData = useMemo(() => {
    let result = filterData(data, filterText);
    if (sortKey) result = sortData(result, sortKey, sortDir);
    return result;
  }, [data, filterText, sortKey, sortDir]);

  const totalRows = processedData.length;
  const containerHeight = containerSize.h - HEADER_HEIGHT;
  const { start, end, scrollTop, setScrollTop } = useVirtualScroll(totalRows, ROW_HEIGHT, containerHeight, 8);
  const visibleRows = useMemo(() => processedData.slice(start, end), [processedData, start, end]);
  const totalHeight = totalRows * ROW_HEIGHT;

  // 初始化 Canvas 渲染器
  useEffect(() => {
    rendererRef.current = new CanvasRenderer(canvasRef.current);
    const resize = () => {
      if (!containerRef.current) return;
      const { width, height } = containerRef.current.getBoundingClientRect();
      setContainerSize({ w: width, h: height });
      rendererRef.current?.setSize(width, height);
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  // 渲染 Canvas（scrollTop 变化触发重绘）
  useEffect(() => {
    if (!rendererRef.current || containerSize.w === 0) return;
    rendererRef.current.render({
      columns: COLUMNS, visibleRows, startIndex: start,
      selectedCell: editCell, sortKey, sortDir,
    });
  }, [visibleRows, start, containerSize, editCell, sortKey, sortDir, scrollTop]);

  // 滚动处理
  const handleScroll = useCallback((e) => {
    setScrollTop(e.target.scrollTop);
  }, [setScrollTop]);

  // 表头点击 → 排序循环：无排序 → 升序 → 降序 → 无排序
  const handleHeaderClick = useCallback((colKey) => {
    if (colKey === sortKey) {
      if (sortDir === "asc") setSortDir("desc");
      else if (sortDir === "desc") { setSortKey(null); setSortDir("asc"); }
    } else { setSortKey(colKey); setSortDir("asc"); }
  }, [sortKey, sortDir]);

  // Canvas 点击
  const handleCanvasClick = useCallback((e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const hit = rendererRef.current?.hitTest(x, y);
    if (!hit) return;
    if (hit.type === "header" && hit.column) handleHeaderClick(hit.column);
    if (hit.type === "cell" && hit.row >= 0 && hit.column) {
      setEditCell({ row: hit.row, col: hit.column });
    }
  }, [handleHeaderClick]);

  // 双击编辑
  const handleCanvasDblClick = useCallback((e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const hit = rendererRef.current?.hitTest(x, y);
    if (hit?.type === "cell" && hit.row >= 0 && hit.column) {
      const rowData = processedData[hit.row];
      setEditCell({ row: hit.row, col: hit.column });
      setEditValue(rowData ? String(rowData[hit.column] ?? "") : "");
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [processedData]);

  // 提交编辑
  const commitEdit = useCallback(() => {
    if (!editCell) return;
    const { row, col } = editCell;
    const targetRow = processedData[row];
    if (!targetRow) { setEditCell(null); return; }
    let newVal = editValue;
    if (col === "age" || col === "salary") newVal = Number(newVal) || 0;
    setData(prev => prev.map(item => item.id === targetRow.id ? { ...item, [col]: newVal } : item));
    setEditCell(null);
  }, [editCell, editValue, processedData]);

  // 编辑框定位：相对于 tall inner div，行在 div 内的位置是 HEADER_HEIGHT + row * ROW_HEIGHT
  const editBoxStyle = useMemo(() => {
    if (!editCell) return { display: "none" };
    const { row, col } = editCell;
    const colIdx = COLUMNS.findIndex(c => c.key === col);
    let left = 0;
    for (let i = 0; i < colIdx; i++) left += COLUMNS[i].width;
    // 编辑框放在 tall div 内，top 是行在 tall div 中的绝对位置
    const top = HEADER_HEIGHT + row * ROW_HEIGHT;
    return { position: "absolute", left: left + 2, top: top + 2, width: COLUMNS[colIdx].width - 4, height: ROW_HEIGHT - 4, display: "block" };
  }, [editCell]);

  // 点击 Canvas 空白区域提交编辑
  const handleCanvasMouseDown = useCallback((e) => {
    if (!editCell || !editValue) return;
    if (e.target !== inputRef.current) commitEdit();
  }, [editCell, editValue, commitEdit]);

  const sortLabel = sortKey
    ? COLUMNS.find(c => c.key === sortKey)?.label + " " + (sortDir === "asc" ? "↑" : "↓")
    : null;

  return (
    <div style={styles.wrapper}>
      <div style={styles.toolbar}>
        <h2 style={{ margin: "0 16px 0 0", fontSize: 18, whiteSpace: "nowrap" }}>虚拟滚动表格</h2>
        <input style={styles.filterInput} placeholder="筛选任意列..." value={filterText} onChange={e => setFilterText(e.target.value)} />
        <span style={styles.stats}>
          共 {totalRows.toLocaleString()} 行
          {filterText ? " (已筛选)" : ""}
          {sortLabel ? " | 排序: " + sortLabel : ""}
        </span>
      </div>
      <div ref={containerRef} style={styles.container} onScroll={handleScroll}>
        <div style={{ height: totalHeight + HEADER_HEIGHT, position: "relative" }}>
          <canvas ref={canvasRef} style={styles.canvas} onClick={handleCanvasClick} onDoubleClick={handleCanvasDblClick} onMouseDown={handleCanvasMouseDown} />
          <input ref={inputRef} style={{ ...styles.editInput, ...editBoxStyle }} value={editValue} onChange={e => setEditValue(e.target.value)} onBlur={commitEdit}
            onKeyDown={e => { if (e.key === "Enter") commitEdit(); if (e.key === "Escape") setEditCell(null); }} />
        </div>
      </div>
    </div>
  );
}

const styles = {
  wrapper: { display: "flex", flexDirection: "column", height: "100vh", fontFamily: "\"Microsoft YaHei\", -apple-system, sans-serif", background: "#f5f6f8", color: "#333" },
  toolbar: { display: "flex", alignItems: "center", padding: "12px 20px", background: "#fff", borderBottom: "1px solid #e0e0e0", gap: 12, flexShrink: 0, flexWrap: "wrap" },
  filterInput: { padding: "6px 14px", border: "1px solid #d9d9d9", borderRadius: 6, fontSize: 13, width: 200, outline: "none" },
  stats: { fontSize: 13, color: "#888", marginLeft: "auto" },
  container: { flex: 1, overflow: "auto", position: "relative", background: "#fff" },
  canvas: { position: "sticky", top: 0, left: 0 },
  editInput: { border: "2px solid #1677ff", borderRadius: 3, padding: "2px 6px", fontSize: 13, outline: "none", fontFamily: "\"Microsoft YaHei\", sans-serif", background: "#fff", zIndex: 10, boxSizing: "border-box" },
};