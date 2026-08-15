const COLUMNS = [
  { key: "id", label: "ID", width: 80, sortable: true },
  { key: "name", label: "姓名", width: 120, sortable: true },
  { key: "age", label: "年龄", width: 70, sortable: true },
  { key: "email", label: "邮箱", width: 200, sortable: true },
  { key: "city", label: "城市", width: 100, sortable: true },
  { key: "department", label: "部门", width: 120, sortable: true },
  { key: "salary", label: "薪资", width: 100, sortable: true },
];

const CITIES = ["北京", "上海", "广州", "深圳", "杭州", "成都", "武汉", "南京"];
const DEPTS = ["技术部", "产品部", "设计部", "市场部", "运营部", "财务部", "人事部"];
const SURNAMES = "赵钱孙李周吴郑王冯陈褚卫蒋沈韩杨朱秦尤许";

function randomName() {
  const s = SURNAMES[Math.floor(Math.random() * SURNAMES.length)];
  const c1 = String.fromCharCode(0x4E00 + Math.random() * 0x9FA5);
  const c2 = String.fromCharCode(0x4E00 + Math.random() * 0x9FA5);
  return s + c1 + c2;
}

export function generateData(count = 100000) {
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    name: randomName(),
    age: 22 + Math.floor(Math.random() * 40),
    email: "user" + (i + 1) + "@example.com",
    city: CITIES[Math.floor(Math.random() * CITIES.length)],
    department: DEPTS[Math.floor(Math.random() * DEPTS.length)],
    salary: Math.floor(5000 + Math.random() * 25000),
  }));
}

export function sortData(data, key, direction) {
  return [...data].sort((a, b) => {
    const va = a[key], vb = b[key];
    if (typeof va === "number") return direction === "asc" ? va - vb : vb - va;
    return direction === "asc" ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
  });
}

export function filterData(data, text) {
  if (!text.trim()) return data;
  const lower = text.toLowerCase();
  return data.filter(row =>
    Object.values(row).some(v => String(v).toLowerCase().includes(lower))
  );
}

export { COLUMNS };