# Cẩm nang Ôn tập OOP C++ — Luồng đọc code, Lý thuyết 6 chương, 15 Bẫy & Chiến thuật tốc độ

> Biên soạn cho ngân hàng **583 câu hỏi OOP C++** (`C1`–`C6`, đã kiểm chứng với `g++ -std=c++17`) từ bộ đề ôn tập cuối kỳ.

---

## 1. Luồng đọc code C++ OOP chuẩn tốc độ (~38 giây/câu)

Đừng đọc tuần tự từ dòng 1 của `class` khi chưa biết `main()` làm gì. Luôn đi từ dưới lên theo 5 bước:

### Bước 0 (3 giây) — Liếc các phương án trả lời trước
- Nếu **KHÔNG** có `Compile Error`: mã gần như chắc chắn hợp lệ cú pháp → không mất công soi dấu `;` hay prototype.
- Nếu **CÓ** `Compile Error` / `Runtime Error`: bật chế độ quét 5 "cờ đỏ" ở Bước 2 ngay.
- Nhìn nhanh điểm khác biệt giữa các phương án (khoảng trắng `45` vs `4 5`, thứ tự dựng/hủy, `endl`).

### Bước 1 (5 giây) — Nhảy thẳng xuống `main()`
- Đếm đối tượng tạo trên **stack** (`Obj a, b(1);`) và **heap** (`new Obj`, `new Derived[3]`).
- Kiểm tra lời gọi hàm có truyền **tham trị** (`Func(Obj x)`) hay gán/trả về theo giá trị (kích hoạt Copy Constructor + Destructor phụ).
- Bỏ qua các hàm/toán tử khai báo trong `class` mà `main()` không hề gọi tới.

### Bước 2 (10 giây) — Quét 5 "cờ đỏ" trên `class` & chữ ký hàm
1. **Truy cập & Kế thừa:** trong `class` mặc định `private` (`struct` mặc định `public`); `class B : A` mặc định kế thừa `private`.
2. **`virtual` & Trừu tượng:** có hàm thuần ảo `= 0` thì không tạo được biến đối tượng trực tiếp; `delete basePtr` mà thiếu `virtual ~Base()` sẽ bỏ qua `~Derived()`.
3. **`const` & `static`:** thành viên `const` hoặc `&` buộc khởi tạo ở Initializer List `: x(v)`; biến `static` buộc định nghĩa ngoài lớp (`int C::x = 0;`); hàm `static` không có `this`.
4. **Tham số & `sizeof`:** biểu thức trong `sizeof(...)` không chạy lúc thực thi (`sizeof(++x)` giữ nguyên `x`); tham số mặc định dồn hết sang phải và không lặp lại ở định nghĩa.
5. **`operator` & `friend`:** `operator<<` / `operator>>` buộc là hàm tự do (`friend`); `=`, `[]`, `()`, `->` buộc là hàm thành viên; hậu tố `operator++(int)` có tham số giả `int`.

### Bước 3 (15 giây) — Trace vòng đời & trạng thái ra nháp ngắn
- **Thứ tự dựng (Constructor):** `virtual base` → `Base` trực tiếp (trái → phải) → thành viên đối tượng (theo **thứ tự khai báo trong `class`**, không theo thứ tự sau dấu `:`) → thân Constructor của lớp hiện tại.
- **Thứ tự hủy (Destructor):** ngược lại hoàn toàn (LIFO) khi thoát `{ ... }` hoặc gọi `delete`.
- Nếu dùng `new` mà không có `delete`, Destructor của đối tượng đó không chạy.

### Bước 4 (5 giây) — Khớp từng ký tự output
- Kiểm tra khoảng trắng, `endl`, tham số cục bộ che khuất (`x` vs `this->x`), và quy tắc C++17 (vế phải phép gán tính trước; `cout << a << b` tính trái sang phải).

---

## 2. Tóm tắt lý thuyết 6 chương (`C1`–`C6`)

### Chương 1 — Class, Constructor, Const/Static & Con trỏ (225 câu)
- Thành viên `const` và tham chiếu `&` phải khởi tạo bằng Initializer List `: a(v)`.
- Thứ tự chạy Initializer List tuân theo thứ tự khai báo thuộc tính trong `class`.
- Biến `static` dùng chung toàn lớp và phải định nghĩa ngoài lớp; hàm `static` không có `this`.
- Đối tượng `const` chỉ gọi được phương thức `const` (`void f() const`).
- Quan hệ `friend` không có tính bắc cầu và không kế thừa.

### Chương 2 — Tham chiếu, Hàm, Scope & Ép kiểu (148 câu)
- `T&` chỉ nhận lvalue; `const T&` nhận cả lvalue và rvalue.
- `sizeof(++x)` không làm thay đổi `x` lúc chạy.
- Độ ưu tiên `,` thấp hơn `=`: `z = x, y` gán `z = x`; `t = (x, y)` gán `t = y`.
- Biến `static` cục bộ trong hàm chỉ khởi tạo duy nhất 1 lần ở lần gọi đầu tiên.

### Chương 3 — Kế thừa & Đa kế thừa (84 câu)
- `class Derived : Base` mặc định là `private` inheritance.
- Constructor chạy từ `Base → Member → Derived`; Destructor ngược lại.
- **Name Hiding:** hàm cùng tên ở `Derived` che toàn bộ hàm nạp chồng cùng tên của `Base` (trừ khi có `using Base::f;`).
- Kế thừa ảo (`virtual public Base`) giúp lớp cuối trong cấu trúc kim cương chỉ giữ 1 bản sao `Base`, và lớp cuối gọi trực tiếp constructor của `Base`.

### Chương 4 — Hàm ảo & Đa hình động (19 câu)
- Đa hình chỉ kích hoạt qua con trỏ `Base*` hoặc tham chiếu `Base&` tới hàm `virtual` (gán theo giá trị `Base b = d;` gây Object Slicing).
- Lớp chứa hàm thuần ảo `= 0` là lớp trừu tượng: không tạo biến trực tiếp được, nhưng vẫn tạo được con trỏ/tham chiếu.
- Luôn khai báo `virtual ~Base()` khi dùng `delete basePtr`.

### Chương 5 — Nạp chồng toán tử (83 câu)
- **Không thể nạp chồng:** `.`, `.*`, `::`, `?:`, `sizeof` (cùng `typeid`, `alignof`, `decltype`).
- **Bắt buộc là hàm thành viên:** `=`, `[]`, `()`, `->`.
- **Thường là hàm bạn `friend`:** `<<`, `>>` và toán tử 2 ngôi cần ép kiểu ngầm ở toán hạng trái (`5 + obj`).
- **Tiền tố vs Hậu tố:** `T& operator++()` vs `T operator++(int)`.

### Chương 6 — Template & Ngoại lệ (24 câu)
- `template <typename T> T f(T a, T b)` không tự ép kiểu giữa 2 đối số khác kiểu (`f(2, 3.5)` lỗi biên dịch).
- Khối `catch` khớp chính xác kiểu hoặc theo kế thừa (`Base` bắt `Derived`), không ép `int` sang `double`.
- Luôn đặt `catch(Derived)` **trước** `catch(Base)` và `catch(...)` **cuối cùng**.

---

## 3. 15 bẫy kinh điển hay rớt điểm

1. `sizeof(++x)` không thực thi `++x`.
2. `ostream& operator<<(ostream&, ...)` trong `class` quên `friend`.
3. Truyền tham trị `f(Obj x)` sinh thêm Copy Constructor + Destructor phụ.
4. `Base *ptr = 0; ptr->Show();` với `Show()` `non-virtual` không đụng `this->field` vẫn in bình thường.
5. `delete basePtr` khi `~Base()` thiếu `virtual` không gọi `~Derived()`.
6. `class B : A` kế thừa `private` mặc định.
7. Name Hiding ở lớp dẫn xuất che hết hàm nạp chồng cùng tên ở lớp cha.
8. Gán thuộc tính `const` hoặc `&` trong thân `{ ... }` thay vì Initializer List.
9. Đọc nhầm thứ tự Initializer List theo danh sách sau `:` thay vì thứ tự khai báo trong `class`.
10. Nhầm tiền tố `operator++()` và hậu tố `operator++(int)`.
11. Quên định nghĩa biến `static` ngoài lớp hoặc dùng `this` trong hàm `static`.
12. Đặt `catch(Base)` trước `catch(Derived)` hoặc `throw int` nhưng chỉ có `catch(double)`.
13. Gọi `template` với 2 kiểu khác nhau cho cùng một tham số kiểu `T`.
14. Tham số mặc định không dồn về bên phải hoặc lặp lại ở cả prototype và definition.
15. In nhầm tham số che khuất `x` thay vì thuộc tính `this->x`.

---

## 4. Chiến thuật tối ưu tốc độ cho bài thi 45 câu / 45 phút

- **Vòng 1 (Phút 0–20):** Quét toàn bộ đề, làm ngay các câu lý thuyết & code ngắn (<15 dòng) trong 20–35 giây/câu; câu dài hoặc trace phức tạp đánh dấu bỏ qua ngay.
- **Vòng 2 (Phút 20–38):** Giải các câu trace vòng đời, con trỏ, đa kế thừa bằng nháp ngắn (`ctor`/`dtor` LIFO).
- **Vòng 3 (Phút 38–45):** Dùng loại trừ theo ký tự khác biệt đầu tiên giữa các đáp án, đối chiếu cân bằng `ctor`/`dtor`, và soát lại các câu đánh dấu trước khi nộp.
