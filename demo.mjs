export function demoData(month) {
  const accounts = [
    { id: 'cash', name: 'Tiền mặt', kind: 'cash', startingBalance: 2_250_000 },
    { id: 'techcombank', name: 'Techcombank', kind: 'bank', startingBalance: 5_200_000 },
    { id: 'vietcombank', name: 'Vietcombank', kind: 'bank', startingBalance: 3_800_000 },
    { id: 'momo', name: 'Ví MoMo', kind: 'ewallet', startingBalance: 780_000 },
  ];
  const examples = [
    [1, 'techcombank', 'salary', 17_800_000, 'Lương tháng', 'income'],
    [2, 'techcombank', 'rent', 5_400_000, 'Tiền nhà'],
    [3, 'momo', 'transport', 86_000, 'Xe đi làm'],
    [4, 'cash', 'food', 240_000, 'Đi chợ cuối tuần'],
    [5, 'vietcombank', 'debt', 1_200_000, 'Khoản trả góp'],
    [6, 'momo', 'food', 95_000, 'Cà phê và ăn sáng'],
    [7, 'vietcombank', 'bills', 410_000, 'Điện và nước'],
    [8, 'cash', 'food', 130_000, 'Ăn trưa'],
    [9, 'techcombank', 'education', 590_000, 'Khóa học'],
    [10, 'momo', 'bills', 180_000, 'Cước Internet'],
    [12, 'techcombank', 'side-income', 3_800_000, 'Dự án cuối tuần', 'income'],
    [13, 'vietcombank', 'shopping', 650_000, 'Đồ dùng gia đình'],
    [14, 'cash', 'health', 260_000, 'Nhà thuốc'],
    [16, 'techcombank', 'debt', 950_000, 'Trả góp thiết bị'],
    [17, 'momo', 'fun', 240_000, 'Vé xem phim'],
    [18, 'cash', 'food', 320_000, 'Đi chợ'],
    [20, 'vietcombank', 'side-income', 2_500_000, 'Hỗ trợ dự án', 'income'],
    [21, 'techcombank', 'transport', 280_000, 'Nạp thẻ xe'],
    [22, 'techcombank', 'shopping', 760_000, 'Đồ dùng cá nhân'],
    [24, 'momo', 'food', 120_000, 'Bữa trưa cùng đồng nghiệp'],
    [25, 'vietcombank', 'bonus', 4_000_000, 'Thưởng dự án', 'income'],
    [26, 'vietcombank', 'fixed-other', 450_000, 'Phí sinh hoạt'],
    [27, 'cash', 'fun', 350_000, 'Sách và triển lãm'],
    [28, 'momo', 'food', 42_000, 'Cà phê sáng'],
    [28, 'techcombank', 'transport', 96_000, 'Di chuyển cuối tuần'],
  ];
  const entries = examples.map(([day, accountId, categoryId, amount, note, type = 'expense'], index) => ({
    id: 'example-' + index,
    date: month + '-' + String(day).padStart(2, '0'),
    accountId,
    categoryId,
    amount,
    type,
    note,
  })).reverse();
  const debts = [
    { id: 'debt-example-1', name: 'Trả góp thiết bị', balance: 9_500_000, minimum: 950_000 },
    { id: 'debt-example-2', name: 'Khoản vay cá nhân', balance: 14_400_000, minimum: 1_200_000 },
  ];
  return { accounts, entries, debts };
}
