import type { TopicId } from '../types/quiz';

export interface CodeReadingStep {
  step: number;
  timeBudget: string;
  title: string;
  goal: string;
  checklist: string[];
  redFlags: string[];
}

export interface WorkedExample {
  id: string;
  title: string;
  badge: string;
  filename: string;
  code: string;
  highlightLines: number[];
  answer: string;
  walkthrough: string[];
}

export interface QuickTable {
  headers: string[];
  rows: string[][];
}

export interface ChapterTheory {
  chapterId: 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'C6';
  title: string;
  summary: string;
  keyRules: string[];
  quickTable?: QuickTable;
  example: {
    filename: string;
    code: string;
    highlightLines: number[];
    note: string;
  };
}

export interface ExamTrap {
  id: string;
  title: string;
  topicId: TopicId;
  severity: 'high' | 'medium';
  signal: string;
  rule: string;
  shortcut: string;
}

export interface SpeedPass {
  pass: string;
  timeWindow: string;
  target: string;
  actions: string[];
}

export interface EliminationTactic {
  title: string;
  when: string;
  how: string;
}

export const CODE_READING_STEPS: CodeReadingStep[] = [
  {
    step: 0,
    timeBudget: '3 giây',
    title: 'Liếc 4–5 đáp án trước khi đọc code',
    goal: 'Xác định ngay chế độ đọc: soi lỗi biên dịch hay trace giá trị đầu ra.',
    checklist: [
      'Nếu KHÔNG có `Compile Error`: code gần như chắc chắn hợp lệ cú pháp — không tốn thời gian soi dấu `;` hay prototype.',
      'Nếu CÓ `Compile Error` / `Runtime Error`: bật chế độ quét lỗi phạm vi `private`, chữ ký hàm, `const`, `abstract class` ngay ở Bước 2.',
      'Soi điểm khác biệt giữa các phương án số/chuỗi (ví dụ `1212` vs `1221`, có dấu cách hay dính liền `45` vs `4 5`).',
    ],
    redFlags: ['Có `Compile Error` ở đáp án', 'Các phương án chỉ khác nhau ở khoảng trắng hoặc thứ tự Destructor'],
  },
  {
    step: 1,
    timeBudget: '5 giây',
    title: 'Nhảy thẳng xuống `main()` đọc trước',
    goal: 'Biết chính xác đối tượng nào thực sự được tạo, hàm nào thật sự được gọi.',
    checklist: [
      'Đếm số đối tượng được tạo trên stack (`Obj a, b(1);`) và trên heap (`new Obj`, `new Derived[3]`).',
      'Xem có truyền tham trị (`Func(Obj x)`) hay trả về giá trị (`return *this;`) khiến Copy Constructor chạy ngầm không.',
      'Lưu ý: nhiều lớp viết thêm hàm `friend` hoặc overload rất dài nhưng `main()` KHÔNG hề gọi tới — bỏ qua phần thừa để tiết kiệm thời gian.',
    ],
    redFlags: ['`Base* p = new Derived`', '`Base obj2 = obj1;`', '`delete[] p;`'],
  },
  {
    step: 2,
    timeBudget: '10 giây',
    title: 'Quét 5 "cờ đỏ" trên khai báo lớp & chữ ký hàm',
    goal: 'Chặn đứng toàn bộ bẫy `Compile Error` và bẫy liên kết hàm trước khi chạy tay.',
    checklist: [
      'Cờ 1 — Truy cập & Kế thừa: thành viên không ghi nhãn trong `class` mặc định là `private` (`struct` là `public`); kế thừa `class B : A` mặc định là `private`.',
      'Cờ 2 — `virtual` & Trừu tượng: có hàm thuần ảo `= 0` thì không thể tạo đối tượng trực tiếp; `delete basePtr` mà thiếu `virtual ~Base()` sẽ không gọi `~Derived()`.',
      'Cờ 3 — `const` & `static`: thuộc tính `const` hoặc tham chiếu `&` bắt buộc khởi tạo qua Initializer List `: x(v)`; hàm `const` chỉ gọi được hàm `const`; biến `static` phải định nghĩa ngoài lớp.',
      'Cờ 4 — Tham số & `sizeof`: mọi biểu thức bên trong `sizeof(...)` KHÔNG thực thi lúc chạy (`sizeof(++x)` giữ nguyên `x`); tham số mặc định phải dồn về bên phải và không lặp lại ở định nghĩa.',
      'Cờ 5 — `operator` & `friend`: toán tử `<<` / `>>` luôn phải là hàm tự do (thường là `friend`); toán tử thành viên 1 ngôi hậu tố có tham số giả `(int)`.',
    ],
    redFlags: ['Thiếu `friend` trước `operator<<`', 'Gán `this->constVar = ...` trong thân constructor', 'Hàm `static` truy cập `this` hoặc biến thường'],
  },
  {
    step: 3,
    timeBudget: '15 giây',
    title: 'Trace vòng đời & trạng thái biến ra nháp ngắn',
    goal: 'Theo dõi thứ tự Constructor / Destructor và giá trị thay đổi qua tham chiếu / con trỏ.',
    checklist: [
      'Thứ tự dựng (Construction): Lớp cơ sở ảo (`virtual base`) → Lớp cơ sở trực tiếp (trái sang phải) → Thuộc tính thành viên (theo thứ tự khai báo trong class, KHÔNG theo thứ tự viết sau dấu `:`) → Thân Constructor của lớp hiện tại.',
      'Thứ tự hủy (Destruction): ngược lại hoàn toàn (LIFO) khi rời khỏi `{ ... }` hoặc khi gọi `delete`.',
      'Nếu cấp phát bằng `new` mà quên `delete` trước khi `return 0;`, Destructor của đối tượng heap đó KHÔNG bao giờ chạy.',
      'Theo dõi biến `static` dùng chung toàn lớp hoặc `static` cục bộ chỉ khởi tạo đúng 1 lần đầu tiên.',
    ],
    redFlags: ['`{ Obj tmp; }` đóng ngoặc nhọn giữa `main()`', 'Thành viên đối tượng bên trong lớp khác (Composition)', 'Truyền tham trị kích hoạt Destructor phụ'],
  },
  {
    step: 4,
    timeBudget: '5 giây',
    title: 'Khớp từng ký tự output (kể cả khoảng trắng & xuống dòng)',
    goal: 'Không mất điểm oan ở bước chọn đáp án cuối cùng.',
    checklist: [
      'Phân biệt `cout << x << y;` (`45`) với `cout << x << " " << y;` (`4 5`) hoặc `endl` (`4\\n5`).',
      'Kiểm tra xem `cout` đang in tham số cục bộ che khuất (`x`) hay thành viên lớp (`this->x`).',
      'Kiểm tra tiền tăng `++x` vs hậu tăng `x++`, và từ C++17 biểu thức `var = ref++` hoặc `cout << f1() << f2()` đánh giá vế phải phép gán trước / trái sang phải ở `<<`.',
    ],
    redFlags: ['Tham số trùng tên thuộc tính (`int x` che `this->x`)', '`endl` vs không có `endl`'],
  },
];

export const WORKED_EXAMPLES: WorkedExample[] = [
  {
    id: 'walk-compile',
    title: 'Ví dụ 1: Bắt lỗi biên dịch trong 10 giây (Cờ `operator<<` & `private`)',
    badge: 'Soi cờ đỏ',
    filename: 'walk_compile.cpp',
    code: `#include <iostream>
using namespace std;

class Exam {
    int prop;
public:
    Exam(int prop = 0) : prop(prop) {}
    ostream& operator<<(ostream&, const Exam);
};

ostream& operator<<(ostream& o, const Exam obj) {
    o << obj.prop;
    return o;
}

int main() {
    Exam obj(5);
    cout << obj;
    return 0;
}`,
    highlightLines: [8, 12],
    answer: 'Compile Error',
    walkthrough: [
      'Bước 0 (3s): Thấy có `Compile Error` trong đáp án → bật chế độ soi cờ đỏ.',
      'Bước 1 (3s): Nhìn `main()` thấy `cout << obj;` → cần toán tử `operator<<(ostream&, const Exam&)`.',
      'Bước 2 (4s): Quét lên dòng 8 thấy `ostream& operator<<(ostream&, const Exam);` nằm trong `class Exam` nhưng THIẾU `friend` → vi phạm số tham số toán tử thành viên (chỉ được 1 tham số), đồng thời hàm tự do ở dòng 12 không truy cập được `obj.prop` đang `private` → Chốt ngay `Compile Error`!',
    ],
  },
  {
    id: 'walk-lifecycle',
    title: 'Ví dụ 2: Trace vòng đời & tham trị trong 20 giây',
    badge: 'Trace LIFO',
    filename: 'walk_lifecycle.cpp',
    code: `#include <iostream>
using namespace std;

class Base {
public:
    Base() { cout << "C"; }
    Base(const Base&) { cout << "K"; }
    ~Base() { cout << "D"; }
};

void PassVal(Base b) {
    cout << "F";
}

int main() {
    Base obj;
    PassVal(obj);
    cout << "M";
    return 0;
}`,
    highlightLines: [7, 11, 16, 17],
    answer: 'CKFDM D (CKFDMD)',
    walkthrough: [
      'Bước 1: `main()` tạo `obj` → gọi `Base()` in `C`.',
      'Bước 2: `PassVal(obj)` nhận **tham trị** `Base b` → gọi Copy Constructor `Base(const Base&)` in `K`, chạy thân hàm in `F`, kết thúc `PassVal` hủy `b` in `D`.',
      'Bước 3: Về `main()` in `M`, rồi kết thúc `main()` hủy `obj` in `D`. Chuỗi chuẩn: `CKFDMD`.',
    ],
  },
];

export const CHAPTER_THEORY: ChapterTheory[] = [
  {
    chapterId: 'C1',
    title: 'Chương 1: Class, Constructor, Const/Static & Con trỏ',
    summary:
      'Trọng tâm về đóng gói dữ liệu, vòng đời đối tượng (Constructor/Copy Constructor/Destructor), từ khóa `const`, `static`, `friend` và quản lý bộ nhớ động.',
    keyRules: [
      'Trong `class`, nhãn truy cập mặc định là `private`; trong `struct` mặc định là `public`.',
      'Member Initializer List (`: a(x), b(y)`) là BẮT BUỘC cho thành viên `const`, thành viên tham chiếu (`&`), hoặc thành viên kiểu lớp không có constructor mặc định.',
      'Thứ tự thực thi Initializer List luôn đi theo **thứ tự khai báo biến trong `class`**, KHÔNG phụ thuộc vào thứ tự viết sau dấu `:`.',
      'Biến `static` của lớp chỉ khai báo bên trong `class` và PHẢI định nghĩa (cấp phát bộ nhớ) ở bên ngoài lớp (`int Base::count = 0;`, trừ `static const int` hằng nguyên).',
      'Phương thức `static` không có con trỏ `this`, nên chỉ truy cập được thành viên `static` khác và không thể khai báo `const` hay `virtual`.',
      'Phương thức `const` (`void Show() const`) cam kết không sửa thuộc tính thường (trừ `mutable`); đối tượng `const` chỉ gọi được phương thức `const`.',
      'Hàm/lớp `friend` không có tính bắc cầu (`A` là bạn `B`, `B` là bạn `C` ⇒ `A` KHÔNG là bạn `C`) và không có tính kế thừa.',
    ],
    quickTable: {
      headers: ['Loại thành viên', 'Nơi khởi tạo bắt buộc', 'Có `this` không?'],
      rows: [
        ['`const` / `&` member', 'Member Initializer List `: x(v)`', 'Có (thuộc từng object)'],
        ['`static` member', 'Định nghĩa ngoài lớp `T C::x = ...;`', 'Không (dùng chung toàn lớp)'],
        ['Hàm `static`', 'Khai báo `static` trong lớp', 'Không (không gọi được biến thường)'],
        ['Hàm `const`', 'Đuôi chữ ký `() const` ở cả khai báo & định nghĩa', 'Có (`const ClassName* const this`)'],
      ],
    },
    example: {
      filename: 'c1_static_init.cpp',
      code: `class Counter {
    static int n;
    const int id;
public:
    Counter(int v) : id(v) { n++; }
    static int getN() { return n; }
};
int Counter::n = 0;`,
      highlightLines: [2, 5, 8],
      note: '`id` là `const` nên buộc khởi tạo qua `: id(v)`; `n` là `static` nên phải định nghĩa `int Counter::n = 0;` ngoài lớp.',
    },
  },
  {
    chapterId: 'C2',
    title: 'Chương 2: Tham chiếu, Hàm, Scope & Ép kiểu',
    summary:
      'Chiếm số lượng lớn câu hỏi bẫy tốc độ ở bài kiểm tra đầu: tham chiếu bí danh, đối số mặc định, nạp chồng hàm, `sizeof`, toán tử dấu phẩy và con trỏ.',
    keyRules: [
      'Tham chiếu (`int& r = x;`) phải khởi tạo ngay lúc khai báo, không thể gán lại để trỏ sang biến khác và không có tham chiếu `NULL`.',
      'Tham chiếu thường (`T&`) chỉ nhận **lvalue** (biến có địa chỉ); `const T&` nhận được cả **rvalue** (hằng số `5`, giá trị tạm `a + b`).',
      'Biểu thức bên trong `sizeof(...)` được tính kiểu lúc biên dịch và **KHÔNG thực thi** lúc chạy (`sizeof(++x)` không làm `x` tăng).',
      'Đối số mặc định phải gom liên tục về phía bên phải danh sách tham số, và **không được lặp lại** giá trị mặc định ở cả khai báo lẫn định nghĩa hàm.',
      'Toán tử dấu phẩy `,` có độ ưu tiên THẤP HƠN dấu `=`: `z = x, y;` gán `z = x`, còn `t = (x, y);` gán `t = y`.',
      'Biến `static` cục bộ bên trong hàm chỉ khởi tạo duy nhất 1 lần ở lần gọi đầu tiên và giữ giá trị qua các lần gọi tiếp theo.',
    ],
    quickTable: {
      headers: ['Khai báo tham số', 'Nhận biến `x` (lvalue)?', 'Nhận hằng `10` / tạm (rvalue)?'],
      rows: [
        ['`void f(int x)`', 'Có (tạo bản sao)', 'Có'],
        ['`void f(int& x)`', 'Có (sửa trực tiếp `x`)', 'Lỗi biên dịch'],
        ['`void f(const int& x)`', 'Có (chỉ đọc)', 'Có'],
      ],
    },
    example: {
      filename: 'c2_sizeof_trap.cpp',
      code: `int x = 5;
float y = 1.5f;
cout << sizeof(x + y) << " ";
cout << sizeof(++x + y) << x;`,
      highlightLines: [3, 4],
      note: '`x + y` có kiểu `float` (4 byte); `++x` bên trong `sizeof` không chạy nên `x` vẫn bằng `5` → in `4 45`.',
    },
  },
  {
    chapterId: 'C3',
    title: 'Chương 3: Kế thừa & Đa kế thừa',
    summary:
      'Cách lớp dẫn xuất kế thừa thuộc tính/phương thức, thứ tự gọi Constructor/Destructor, quy tắc Name Hiding và kế thừa ảo giải quyết bài toán kim cương (Diamond).',
    keyRules: [
      'Cú pháp `class Derived : Base` không ghi rõ phạm vi sẽ mặc định là `private` inheritance (`struct` mặc định là `public`).',
      'Thành viên `private` của `Base` vẫn tồn tại trong bộ nhớ của `Derived` (tính vào `sizeof(Derived)`), nhưng `Derived` không truy cập trực tiếp được.',
      'Thứ tự gọi Constructor: **Base (hoặc các Base từ trái sang phải) → Thành viên đối tượng → Derived**. Destructor chạy theo thứ tự ngược lại hoàn toàn.',
      'Nếu lớp cơ sở `Base` không có constructor mặc định `Base()`, constructor của `Derived` BẮT BUỘC gọi tường minh `: Base(args)` ở Initializer List.',
      '**Name Hiding**: Nếu `Derived` định nghĩa hàm trùng tên với `Base` (dù khác tham số!), toàn bộ hàm cùng tên của `Base` bị che khuất trừ khi có `using Base::f;`.',
      'Trong đa kế thừa hình thoi (Diamond), dùng `class B : virtual public A` và `class C : virtual public A` để `D` chỉ chứa 1 bản sao `A`; lớp cháu `D` chịu trách nhiệm gọi trực tiếp constructor của lớp cơ sở ảo `A`.',
    ],
    quickTable: {
      headers: ['Thành viên ở `Base`', '`public` inheritance', '`protected` inheritance', '`private` inheritance'],
      rows: [
        ['`public`', '`public`', '`protected`', '`private`'],
        ['`protected`', '`protected`', '`protected`', '`private`'],
        ['`private`', 'Không truy cập trực tiếp', 'Không truy cập trực tiếp', 'Không truy cập trực tiếp'],
      ],
    },
    example: {
      filename: 'c3_order_hiding.cpp',
      code: `class Base {
public:
    Base() { cout << "B"; }
    ~Base() { cout << "~B"; }
};
class Derived : public Base {
public:
    Derived() { cout << "D"; }
    ~Derived() { cout << "~D"; }
};
// Derived obj; -> BD~D~B`,
      highlightLines: [3, 4, 8, 9],
      note: 'Constructor đi từ gốc xuống ngọn (`B` → `D`); Destructor đi từ ngọn về gốc (`~D` → `~B`).',
    },
  },
  {
    chapterId: 'C4',
    title: 'Chương 4: Hàm ảo & Đa hình động',
    summary:
      'Cơ chế liên kết động qua con trỏ/tham chiếu lớp cơ sở, bảng hàm ảo (`vtable`), hàm thuần ảo, lớp trừu tượng và `virtual destructor`.',
    keyRules: [
      'Đa hình động CHỈ xảy ra khi gọi hàm `virtual` thông qua **con trỏ (`Base*`)** hoặc **tham chiếu (`Base&`)**. Gọi qua biến giá trị (`Base b = d;`) sẽ bị **Object Slicing** (cắt cụt phần `Derived`) và gọi bản của `Base`.',
      'Từ khóa `virtual` có tính kế thừa xuống các lớp con: một khi `Base::f()` là `virtual`, hàm `f()` ghi đè ở `Derived` tự động là `virtual` dù không viết lại từ khóa.',
      'Lớp có ít nhất một **hàm thuần ảo** (`virtual void f() = 0;`) là **lớp trừu tượng (Abstract Class)**: không thể khai báo biến đối tượng trực tiếp, nhưng VẪN khai báo được con trỏ/tham chiếu `Base*` / `Base&`.',
      'Nếu lớp dẫn xuất không cài đặt đủ toàn bộ hàm thuần ảo của lớp cơ sở, lớp dẫn xuất đó cũng trở thành lớp trừu tượng.',
      'Luôn đặt `virtual ~Base()` khi dùng đa hình qua con trỏ `Base* ptr = new Derived; delete ptr;` — nếu thiếu `virtual`, chỉ `~Base()` chạy gây rò rỉ tài nguyên của `Derived`.',
      'Bên trong Constructor/Destructor của `Base`, cơ chế `virtual` tạm thời bị vô hiệu hóa cho các lớp con chưa dựng/đã hủy: lời gọi hàm ảo sẽ gọi phiên bản của chính lớp đang chạy ctor/dtor đó.',
    ],
    quickTable: {
      headers: ['Cách gọi `ptr->f()`', '`f()` không `virtual`', '`f()` có `virtual`'],
      rows: [
        ['`Base* p = new Derived`', 'Gọi `Base::f()` (liên kết tĩnh)', 'Gọi `Derived::f()` (liên kết động qua vptr)'],
        ['`Base b = derivedObj`', 'Gọi `Base::f()` (Object Slicing)', 'Vẫn gọi `Base::f()` (vì `b` là `Base`)'],
        ['`delete p` (hàm hủy)', 'Chỉ gọi `~Base()`', 'Gọi `~Derived()` rồi `~Base()`'],
      ],
    },
    example: {
      filename: 'c4_virtual_dtor.cpp',
      code: `class Base {
public:
    virtual void Show() { cout << "B"; }
    virtual ~Base() { cout << "~B"; }
};
class Derived : public Base {
public:
    void Show() override { cout << "D"; }
    ~Derived() { cout << "~D"; }
};
// Base* p = new Derived; p->Show(); delete p; -> D~D~B`,
      highlightLines: [3, 4, 8, 9],
      note: 'Nhờ `virtual` ở cả `Show()` và `~Base()`, con trỏ `Base*` gọi đúng `Derived::Show()` và `~Derived()` trước `~Base()`.',
    },
  },
  {
    chapterId: 'C5',
    title: 'Chương 5: Nạp chồng toán tử (Operator Overloading)',
    summary:
      'Cách viết toán tử thành viên vs hàm `friend`, tiền tố/hậu tố `++`, toán tử nhập xuất `<<`/`>>`, toán tử chuyển kiểu `operator T()` và `new`/`delete`.',
    keyRules: [
      '5 toán tử **KHÔNG THỂ** nạp chồng: `.` (truy cập thành viên), `.*` (con trỏ thành viên), `::` (định phạm vi), `?:` (ba ngôi), `sizeof` (cùng `typeid`, `alignof`, `decltype`).',
      '4 toán tử **BẮT BUỘC là hàm thành viên** (không được viết dạng hàm tự do): `=`, `[]`, `()`, `->`.',
      'Toán tử `<<` và `>>` với `ostream`/`istream` **BẮT BUỘC là hàm tự do** (thường khai báo `friend`), trả về `ostream&` / `istream&` để nối chuỗi `cout << a << b`.',
      'Phân biệt `++`: Tiền tố `T& operator++()` (0 tham số nếu là thành viên); Hậu tố `T operator++(int)` (có tham số giả `int`).',
      'Toán tử thành viên 2 ngôi nhận **1 tham số** (`this` là toán hạng trái); hàm `friend` 2 ngôi nhận **2 tham số** (cho phép ép kiểu ngầm định cho cả toán hạng trái, vd `5 + obj`).',
      'Toán tử chuyển đổi kiểu `operator double()` không ghi kiểu trả về ở đầu chữ ký (kiểu trả về chính là `double`).',
    ],
    quickTable: {
      headers: ['Toán tử', 'Dạng thành viên', 'Dạng hàm `friend`'],
      rows: [
        ['2 ngôi `+`, `==`', '1 tham số (`obj1 + 5` OK, `5 + obj1` lỗi)', '2 tham số (`5 + obj1` ép kiểu được)'],
        ['Tiền tố `++x`', '`T& operator++()`', '`T& operator++(T&)`'],
        ['Hậu tố `x++`', '`T operator++(int)`', '`T operator++(T&, int)`'],
        ['`<<`, `>>`', 'Không dùng được với `cout << obj`', '`friend ostream& operator<<(ostream&, const T&)`'],
      ],
    },
    example: {
      filename: 'c5_inc_friend.cpp',
      code: `class Num {
    int v;
public:
    Num(int v = 0) : v(v) {}
    Num& operator++() { ++v; return *this; }      // tiền tố
    Num operator++(int) { Num t = *this; v++; return t; } // hậu tố
    friend ostream& operator<<(ostream& o, const Num& x) {
        return o << x.v;
    }
};`,
      highlightLines: [5, 6, 7],
      note: 'Hậu tố có tham số giả `int` và trả về bản sao cũ theo giá trị; `operator<<` là hàm `friend` trả về `ostream&`.',
    },
  },
  {
    chapterId: 'C6',
    title: 'Chương 6: Template & Ngoại lệ (Exception Handling)',
    summary:
      'Khuôn mẫu hàm/lớp (`template <typename T>`), chuyên biệt hóa (specialization), và cơ chế ném/bắt ngoại lệ `try / throw / catch`.',
    keyRules: [
      'Với function template `template <typename T> T add(T a, T b)`, trình biên dịch **KHÔNG ép kiểu ngầm định** khi suy luận `T`: gọi `add(2, 3.5)` sẽ lỗi biên dịch trừ khi chỉ định tường minh `add<double>(2, 3.5)`.',
      'Khi có cả hàm thường và hàm template khớp cùng lời gọi, trình biên dịch ưu tiên **hàm thường khớp chính xác** (non-template) trước.',
      'Mỗi thể hiện `ClassTemplate<int>` và `ClassTemplate<double>` là hai lớp độc lập, có bản sao biến `static` **riêng biệt** cho từng kiểu.',
      'Trong `try / catch`, kiểu của đối tượng bị `throw` được khớp chính xác hoặc theo quan hệ kế thừa (`Base` bắt được `Derived`, KHÔNG ép kiểu ngầm `int` sang `double`).',
      'Thứ tự các khối `catch`: PHẢI đặt `catch(Derived)` **trước** `catch(Base)` và `catch(...)` luôn đặt **cuối cùng** (nếu đặt `catch(Base)` trước sẽ nuốt mất `Derived`).',
      'Khi ném ngoại lệ, các đối tượng cục bộ trong khối `try` được tự động hủy theo thứ tự ngược lại (**Stack Unwinding**) trước khi nhảy vào khối `catch`.',
    ],
    quickTable: {
      headers: ['Tình huống', 'Hành vi C++ chuẩn'],
      rows: [
        ['`throw 10;` gặp `catch(double)`', 'Không khớp! Chỉ khớp `catch(int)` hoặc `catch(...)`'],
        ['`throw Derived();`', 'Khớp `catch(Derived)` nếu đặt trước, hoặc `catch(Base&)`'],
        ['`catch(...)`', 'Bắt mọi kiểu ngoại lệ, bắt buộc đứng cuối dãy `catch`'],
        ['`add(2, 3.5)` với `template<class T> T add(T,T)`', 'Compile Error (nhập nhằng suy luận `T`: `int` vs `double`)'],
      ],
    },
    example: {
      filename: 'c6_template_catch.cpp',
      code: `template <typename T>
T Max(T a, T b) { return a > b ? a : b; }

try {
    throw 10;
} catch (double) {
    cout << "D";
} catch (int x) {
    cout << "I:" << x;
}`,
      highlightLines: [2, 6, 8],
      note: '`throw 10` không ép kiểu sang `double` nên nhảy qua `catch(double)` xuống đúng `catch(int)` in `I:10`.',
    },
  },
];

export const EXAM_TRAPS: ExamTrap[] = [
  {
    id: 'trap-sizeof',
    title: 'Biểu thức bên trong `sizeof(...)` không bao giờ chạy',
    topicId: 'namespace-scope',
    severity: 'high',
    signal: 'Thấy `sizeof(++x)`, `sizeof(x++ + y)` rồi dòng dưới in `x`.',
    rule: '`sizeof` tính kích thước theo kiểu tại thời điểm biên dịch, không sinh mã thực thi biểu thức toán hạng.',
    shortcut: 'Giữ nguyên giá trị `x` như trước dòng `sizeof`; chỉ nhìn kiểu kết quả (`int` = 4, `float` = 4, `double` = 8 trên 64-bit phổ thông).',
  },
  {
    id: 'trap-ostream-friend',
    title: 'Quên `friend` khi khai báo `operator<<` bên trong class',
    topicId: 'operator-overloading',
    severity: 'high',
    signal: 'Bên trong `class` có dòng `ostream& operator<<(ostream&, const T&);` không có `friend`.',
    rule: 'Toán tử thành viên luôn có `this` ngầm định, nên 2 tham số thành tổng cộng 3 tham số (`operator<<` chỉ được 2). Ngoài ra định nghĩa tự do bên ngoài không đọc được thuộc tính `private`.',
    shortcut: 'Thấy `ostream& operator<<(ostream&, ...)` trong `class` mà thiếu `friend` → kiểm tra xem có đáp án `Compile Error` và chốt ngay.',
  },
  {
    id: 'trap-pass-by-value',
    title: 'Truyền/trả về theo giá trị đẻ thêm Copy Constructor & Destructor',
    topicId: 'constructor-destructor',
    severity: 'high',
    signal: 'Hàm `void f(Obj x)` hoặc `Obj operator=(...)` không có dấu `&`, trong khi `~Obj()` có `cout`.',
    rule: 'Truyền tham trị gọi Copy Constructor tạo bản sao cục bộ; khi hàm kết thúc, bản sao bị hủy nên `~Obj()` chạy thêm 1 lần so với số đối tượng trong `main()`.',
    shortcut: 'Đếm số lần tạo (`ctor` + `copy ctor`) và đối chiếu 1-1 với số lần gọi `~dtor()` — tổng lần tạo phải bằng tổng lần hủy.',
  },
  {
    id: 'trap-null-nonvirtual',
    title: 'Con trỏ NULL gọi phương thức `non-virtual` không đụng `this->field`',
    topicId: 'class-object',
    severity: 'high',
    signal: '`Base *ptr = 0; ptr->Show();` với `Show()` chỉ `cout << "CNTT";`.',
    rule: 'Hàm không `virtual` liên kết tĩnh tại compile-time; nếu thân hàm không giải tham chiếu `this->thuocTinh`, nhiều đề chạy ra kết quả `cout` bình thường (còn nếu `Show()` là `virtual` hoặc đọc `this->x` sẽ crash).',
    shortcut: 'Kiểm tra 2 điều kiện: `Show()` có `virtual` không? Có đọc/ghi thuộc tính `this->...` không? Nếu cả hai đều KHÔNG → xem phần đáp án in chuỗi.',
  },
  {
    id: 'trap-virtual-dtor',
    title: 'Thiếu `virtual` ở Destructor khi `delete basePtr`',
    topicId: 'polymorphism-virtual',
    severity: 'high',
    signal: '`Base* p = new Derived;` theo sau bởi `delete p;`.',
    rule: 'Nếu `~Base()` không có `virtual`, `delete p` liên kết tĩnh theo kiểu con trỏ `Base*` và CHỈ gọi `~Base()`, bỏ qua hoàn toàn `~Derived()`.',
    shortcut: 'Soi chữ ký `~Base()` ngay: có `virtual` → in `~Derived` rồi `~Base`; không `virtual` → chỉ in `~Base`.',
  },
  {
    id: 'trap-private-inherit',
    title: 'Kế thừa mặc định của `class` là `private`',
    topicId: 'inheritance',
    severity: 'high',
    signal: '`class Derived : Base { ... };` (quên chữ `public`) và `main()` gọi hàm của `Base`.',
    rule: 'Khi bỏ trống từ khóa sau dấu `:`, `class` mặc định kế thừa `private`, biến mọi thành viên `public` của `Base` thành `private` trong `Derived` khiến `main()` không gọi được.',
    shortcut: 'Thấy `class B : A` mà `main()` gọi `b.funcOfA()` → kiểm tra ngay `Compile Error` do truy cập thành viên `private`.',
  },
  {
    id: 'trap-name-hiding',
    title: 'Name Hiding: Lớp con định nghĩa hàm cùng tên che hết nạp chồng của lớp cha',
    topicId: 'inheritance',
    severity: 'medium',
    signal: '`Base` có `void f(int)`, `Derived` có `void f(double)` (hoặc `void f()`), `main()` gọi `d.f(5)`.',
    rule: 'Trong C++, nạp chồng không xuyên qua phạm vi kế thừa: hàm `f` ở `Derived` che khuất mọi phiên bản `f` ở `Base` (trừ khi có `using Base::f;`).',
    shortcut: '`d.f(...)` chỉ tìm trong `Derived` trước: khớp được (kể cả ép kiểu `int`→`double`) thì dùng bản `Derived`, không khớp được tham số thì báo `Compile Error`.',
  },
  {
    id: 'trap-const-init-list',
    title: 'Gán thành viên `const` hoặc `&` bên trong thân Constructor',
    topicId: 'const-static',
    severity: 'high',
    signal: 'Class có `const int x;` hoặc `int& r;`, nhưng constructor viết `{ this->x = v; }`.',
    rule: 'Thành viên `const` và tham chiếu phải được khởi tạo tại thời điểm tạo biến (Member Initializer List `: x(v)`), vào thân `{ ... }` là phép gán và bị trình biên dịch từ chối.',
    shortcut: 'Thấy thuộc tính `const`/`&` mà constructor gán trong ngoặc nhọn `{ ... }` → `Compile Error`.',
  },
  {
    id: 'trap-init-order',
    title: 'Thứ tự Initializer List chạy theo thứ tự khai báo trong class',
    topicId: 'constructor-destructor',
    severity: 'medium',
    signal: 'Class khai báo `int a; int b;` nhưng viết `: b(10), a(b)`.',
    rule: 'Trình biên dịch luôn khởi tạo `a` trước `b` vì `a` được khai báo phía trên `b`. Lúc `a(b)` chạy, `b` chưa khởi tạo nên `a` mang giá trị rác.',
    shortcut: 'Đừng đọc thứ tự sau dấu `:` — luôn đọc từ trên xuống dưới trong phần khai báo thuộc tính của `class`.',
  },
  {
    id: 'trap-postfix-int',
    title: 'Quên phân biệt tiền tố `operator++()` và hậu tố `operator++(int)`',
    topicId: 'operator-overloading',
    severity: 'medium',
    signal: 'Trong lớp có cả `operator++()` và `operator++(int)`, `main()` dùng `++obj` lẫn `obj++`.',
    rule: 'Tham số giả `int` đánh dấu bản hậu tố (`obj++`): thường tạo biến tạm giữ giá trị cũ, tăng thuộc tính rồi trả về bản tạm theo giá trị.',
    shortcut: 'Có `(int)` = hậu tố (`obj++`); không tham số = tiền tố (`++obj`). Nếu đề dùng `obj++` mà lớp chỉ viết `operator++()` → `Compile Error`.',
  },
  {
    id: 'trap-static-def',
    title: 'Thuộc tính `static` chưa định nghĩa ngoài lớp hoặc hàm `static` đụng `this`',
    topicId: 'const-static',
    severity: 'high',
    signal: 'Có `static int x;` trong `class`, tìm xem ngoài `class` có dòng `int C::x = ...;` không.',
    rule: 'Nếu thuộc tính `static` được sử dụng (lấy địa chỉ/ghi/đọc ngoài compile-time const) mà quên định nghĩa ngoài lớp sẽ gặp lỗi Linker (`Compile Error`). Hàm `static` không có `this`.',
    shortcut: 'Kiểm tra 2 thứ: (1) có `int ClassName::var` ở ngoài chưa; (2) bên trong hàm `static` có gọi biến non-static hay dùng `this` không.',
  },
  {
    id: 'trap-catch-order',
    title: 'Đặt `catch(Base)` trước `catch(Derived)` hoặc ném kiểu không khớp',
    topicId: 'template-exception',
    severity: 'high',
    signal: 'Khối `try` có nhiều `catch` liên tiếp hoặc `throw 10;` gặp `catch(double)`.',
    rule: '`catch` kiểm tra từ trên xuống dưới và KHÔNG ép kiểu sơ cấp (`int` không tự sang `double`). Đặt `catch(Base)` trước sẽ chặn mất `Derived`.',
    shortcut: 'Kiểm tra đúng kiểu được `throw`: khớp chính xác kiểu hay `catch(...)`, và đối với lớp kế thừa phải kiểm tra thứ tự từ trên xuống.',
  },
  {
    id: 'trap-template-deduce',
    title: 'Template không ép kiểu ngầm khi suy luận 2 tham số cùng `T`',
    topicId: 'template-exception',
    severity: 'medium',
    signal: '`template <class T> T f(T a, T b)` được gọi bằng `f(3, 4.5)`.',
    rule: 'Khác với hàm thường, template không tự ép `int` thành `double` để khớp một `T` duy nhất (`T` bị suy luận vừa là `int` vừa là `double`).',
    shortcut: 'Nếu 2 đối số khác kiểu truyền vào cùng một kiểu `T` mà không có `<double>` tường minh → `Compile Error`.',
  },
  {
    id: 'trap-default-arg',
    title: 'Tham số mặc định sai vị trí hoặc lặp lại ở định nghĩa hàm',
    topicId: 'reference-parameter',
    severity: 'medium',
    signal: '`void f(int a = 1, int b)` hoặc khai báo trong class có `= 1` và định nghĩa ngoài class lại viết `= 1`.',
    rule: 'Tham số có giá trị mặc định phải nằm liên tục tận cùng bên phải, và chỉ được ghi giá trị mặc định 1 lần (thường ở prototype trong class).',
    shortcut: 'Quét từ phải sang trái: hễ gặp tham số KHÔNG có `= ...` đứng sau tham số CÓ `= ...` → `Compile Error`.',
  },
  {
    id: 'trap-shadow-local',
    title: 'Tham số/biến cục bộ che khuất thuộc tính `this->x`',
    topicId: 'namespace-scope',
    severity: 'medium',
    signal: 'Hàm `void Set(int x)` viết `this->x = x++; cout << x;` (không ghi `this->x` trong `cout`).',
    rule: 'Bên trong hàm, tên `x` luôn ưu tiên tham số/biến cục bộ gần nhất; muốn đụng thuộc tính lớp phải viết `this->x`.',
    shortcut: 'Trong `cout << x`, luôn nhìn lên danh sách tham số trước để xem `x` có bị che khuất không.',
  },
];

export const SPEED_STRATEGIES: {
  passes: SpeedPass[];
  eliminations: EliminationTactic[];
  checklist: string[];
} = {
  passes: [
    {
      pass: 'Vòng 1 — Quét nhanh ăn chắc',
      timeWindow: 'Phút 0 – 20',
      target: 'Hoàn thành ~25–30 câu dễ/trung bình (lý thuyết, code ngắn <15 dòng, bẫy quen thuộc).',
      actions: [
        'Áp dụng đúng Bước 0 → Bước 2: câu nào đọc `main()` thấy rõ ngay hoặc bắt trúng cờ đỏ `Compile Error` thì chọn liền trong 20–30 giây.',
        'Bất kỳ câu nào code >25 dòng, đa kế thừa lồng nhau, hay phải vẽ bảng trace biến phức tạp → gắn cờ/đánh dấu bỏ qua ngay, KHÔNG sa lầy.',
      ],
    },
    {
      pass: 'Vòng 2 — Xử lý câu nặng có nháp',
      timeWindow: 'Phút 20 – 38',
      target: 'Giải dứt điểm 10–15 câu trace vòng đời, con trỏ, nạp chồng toán tử dài.',
      actions: [
        'Ghi ngắn gọn ra nháp chuỗi sự kiện: `obj1: C`, `tmp: K ~D` thay vì cố nhớ trong đầu để tránh loạn thứ tự Destructor.',
        'Kiểm tra kỹ từ khóa `virtual`, `const`, truyền tham trị vs tham chiếu ở từng dòng gọi hàm.',
      ],
    },
    {
      pass: 'Vòng 3 — Soát bẫy & khớp output',
      timeWindow: 'Phút 38 – 45',
      target: 'Khóa chắc các câu phân vân và kiểm tra lại những câu có `Another Answer` / khoảng trắng.',
      actions: [
        'Với câu còn phân vân, dùng kỹ thuật loại trừ nhanh theo ký tự đầu/cuối của output.',
        'Rà soát lại mọi câu đánh dấu để chắc chắn không bỏ sót câu chưa chọn đáp án.',
      ],
    },
  ],
  eliminations: [
    {
      title: 'So sánh ký tự khác biệt đầu tiên',
      when: '4 phương án đều là chuỗi output dài gần giống nhau (ví dụ `CBaseA.CCBaseA...`).',
      how: 'Chỉ cần trace đến đúng vị trí khác biệt đầu tiên (thường là Constructor của thành viên hay Copy Constructor) là loại ngay được 2–3 phương án mà không cần trace hết chương trình.',
    },
    {
      title: 'Quy tắc cân bằng Constructor / Destructor',
      when: 'Output in cặp ký tự dựng/hủy (`C`/`D` hoặc `~A`/`~B`).',
      how: 'Đếm số đối tượng được tạo trên stack + bản sao truyền tham trị: nếu không dùng `new` thiếu `delete`, số lần hủy phải khớp 100% với số lần dựng.',
    },
    {
      title: 'Phép thử `Compile Error` 5 giây',
      when: 'Đáp án có lựa chọn `Compile Error`.',
      how: 'Chạy 5 cờ đỏ (truy cập `private`, thiếu `friend`, thiếu khởi tạo `const`/`&`, sai chữ ký `operator`, gọi hàm lớp trừu tượng). Nếu tất cả đều sạch, gạch `Compile Error` ngay.',
    },
    {
      title: 'Chốt kiểu trả về & `const` để loại đáp án điền khuyết',
      when: 'Câu hỏi chọn dòng code thích hợp điền vào chỗ `###`.',
      how: 'Kiểm tra vế gọi ở `main()` cần trả về tham chiếu `&` (gán trái / nối chuỗi `cout <<`) hay giá trị, có sửa dữ liệu không để loại ngay 2–3 dòng khai báo sai kiểu.',
    },
  ],
  checklist: [
    'Đọc đáp án trước, nhảy thẳng vào `main()` trước khi đọc thân các lớp phụ.',
    '`sizeof(...)` KHÔNG bao giờ thực thi biểu thức tăng/giảm bên trong.',
    'Thành viên `const` và `&` buộc khởi tạo ở Initializer List; thứ tự chạy theo thứ tự khai báo trong `class`.',
    'Biến `static` của lớp phải có định nghĩa ngoài lớp; hàm `static` không có `this`.',
    '`operator<<` / `operator>>` phải là hàm tự do (`friend`), còn `=`, `[]`, `()`, `->` bắt buộc là hàm thành viên.',
    'Hậu tố `operator++(int)` có tham số giả `int` và trả về giá trị trước khi tăng.',
    'Đa hình cần `virtual` + con trỏ/tham chiếu; nhớ `virtual ~Base()` khi `delete basePtr`.',
    '`catch(Derived)` đặt trước `catch(Base)`, `catch(...)` đặt cuối cùng; `template` không tự ép kiểu giữa 2 đối số cùng `T`.',
  ],
};
