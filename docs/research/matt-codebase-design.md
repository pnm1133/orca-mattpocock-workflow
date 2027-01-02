# Codebase design theo Matt Pocock

File này viết tiếng Việt vì dành cho owner đọc và theo dõi. Agent cần luật gốc thì đọc skill `codebase-design`. Phần nói về một dự án cụ thể đã được bỏ ra. File này chỉ giữ phần dùng chung được cho mọi repo.

- **Ngày lấy nguồn:** 2026-12-25, repo `mattpocock/skills`, commit `688f28b1`.
- **Thứ tự mục:** theo phần 05 "Codebase Design" của khóa Software Factories for Real Engineers.
- **Giới hạn:** chưa ai xem video của khóa học. Nội dung lấy từ skill, trang docs và pull request công khai của Matt. Không trang nào ghi rõ nó ứng với bài học nào, nên việc ghép nguồn vào từng bài là suy luận.
- **Ngôn ngữ:** ví dụ của Matt là TypeScript. Chỗ nào nói về Dart là đề xuất riêng, không phải lời Matt.
- **File liên quan:** [matt-domain-modeling.md](matt-domain-modeling.md), [matt-wayfinder.md](matt-wayfinder.md).

## 1. Rescuing A Legacy Codebase

Không có trang công khai nào dành riêng cho bài này. Phần dưới gom từ docs của `improve-codebase-architecture`.

Matt nói skill này chỉ giúp được một phần. Nó chạy tốt trên codebase lớn thiếu cấu trúc thống nhất. Với dự án đã quá rối, có người thấy model cứ chạy vòng quanh.

Chưa có skill `/refactor` riêng cho trường hợp đó. Docs có hai lời khuyên dùng được ngay:

1. Nếu repo chưa có bộ từ chung, chạy `/grill-with-docs` trước để tạo. Kết quả sau đó thường tốt hơn nhiều.
2. Ưu tiên sửa chỗ hay thay đổi. Làm đẹp một chỗ không ai đụng tới thì không thu lại được công.

## 2. A Language For Good Codebases

Nguồn là skill `codebase-design`. Skill này là bộ từ để nói về thiết kế, không phải một quy trình.

| Từ | Nghĩa | Không dùng từ |
| --- | --- | --- |
| Module | Bất cứ thứ gì có interface và phần code bên trong: một hàm, một class, một package | component, service |
| Interface | Mọi điều người gọi phải biết để dùng đúng: tham số, thứ tự gọi, lỗi, config cần có | API, signature |
| Depth | Người gọi làm được bao nhiêu việc, so với lượng thứ họ phải học | |
| Seam | Chỗ đổi được hành vi mà không phải sửa code tại chỗ đó | boundary |
| Adapter | Một thứ cụ thể cắm vào seam, ví dụ bản thật và bản giả cho test | |
| Leverage | Lợi cho người gọi: học ít, làm được nhiều | |
| Locality | Lợi cho người bảo trì: sửa một chỗ, mọi nơi gọi đều đúng | |

- **Deep module:** interface nhỏ, bên trong lo nhiều việc. Giống máy pha cà phê chỉ có một nút.
- **Shallow module:** interface phức tạp gần bằng code bên trong. Giống máy bắt mình tự chỉnh nhiệt, áp suất và thời gian.

Hai điểm dễ hiểu sai:

- Interface ở đây rộng hơn `abstract class` trong Dart. "Phải gọi `init()` trước" cũng là một phần của interface.
- Không đo depth bằng số dòng code. Đo kiểu đó thì viết code dài ra cũng được điểm.

**Lỗi hay gặp:** gõ `/codebase-design` rồi bảo agent "làm đi". Skill không có bước nào để dừng, nên từng có phiên đốt 100k token để thiết kế lại thứ không ai hỏi. Hãy chạy `/improve-codebase-architecture`, `/grill-with-docs` hoặc `/tdd`, và để chúng tự dùng bộ từ này.

## 3. Searching For Shallow Modules

Cách tìm lấy từ skill `improve-codebase-architecture`. Các dấu hiệu cần để ý:

1. Muốn hiểu một khái niệm phải mở nhiều file nhỏ.
2. Interface phức tạp gần bằng code bên trong.
3. Hàm được tách ra chỉ để dễ test, còn bug thật nằm ở cách gọi hàm.
4. Các module dính chặt nhau, chi tiết bên trong lọt ra ngoài.
5. Chỗ chưa có test, hoặc khó test qua interface hiện tại.

Gặp chỗ nghi ngờ thì dùng **deletion test**, tức là tưởng tượng xóa module đó đi:

- Độ phức tạp biến mất: module chỉ chuyển tiếp lời gọi. Có thể bỏ.
- Độ phức tạp hiện lại ở nhiều nơi gọi: module đang có ích. Nên giữ.

## 4. Seams & Adapters

Luật chính của Matt: **một adapter là seam giả, hai adapter mới là seam thật**. Đừng tạo interface khi chưa có gì thay đổi qua nó. Hai adapter thường gặp là bản chạy thật và bản dùng trong test.

Cách đặt seam tùy vào thứ mà module phụ thuộc. `DEEPENING.md` chia làm 4 loại:

| Loại phụ thuộc | Ví dụ | Cách test |
| --- | --- | --- |
| In-process | Tính toán thuần, không đọc ghi gì | Gộp lại, test thẳng. Không cần adapter |
| Local-substitutable | Database có bản chạy được trong test | Chạy bản đó trong test. Seam nằm bên trong |
| Remote but owned | Server của chính mình | Tạo interface. Bản thật gọi mạng, bản test nằm trong bộ nhớ |
| True external | Dịch vụ bên thứ ba | Truyền từ ngoài vào, test dùng mock |

Module có thể có seam riêng ở bên trong cho test của nó. Đừng đưa seam đó ra interface chỉ vì test cần.

Khi chưa chắc interface nào tốt, dùng **Design It Twice**. Ít nhất 3 subagent cùng thiết kế một module theo hướng khác hẳn nhau. Agent chính so sánh rồi khuyên chọn một bản.

## 5. Making Legacy Code Testable

Không có trang công khai nào dành riêng cho bài này. Phần dưới ghép từ `codebase-design`, `DEEPENING.md`, và `mocking.md` của skill `tdd`.

Docs có nhắc một cách dùng cho code cũ: chạy `/improve-codebase-architecture` để tìm seam còn thiếu, trước khi viết test.

- Hàm nên nhận thứ cần dùng từ bên ngoài, đừng tự tạo bên trong.
- Hàm nên trả kết quả về, đừng âm thầm sửa dữ liệu của người gọi.
- Chốt seam sẽ test với người dùng trước khi viết test đầu tiên.
- Chỉ mock thứ nằm ngoài hệ thống: server bên ngoài, giờ, số ngẫu nhiên. Không mock class của chính mình.
- Mock phải giống thật. Mock trả về thứ mà server thật không bao giờ trả thì test xanh cũng vô nghĩa.
- Khi module mới đã có test ở interface, xóa test cũ của các module nhỏ. Đừng giữ cả hai lớp.

## 6. Enforcing Module Boundaries

Nguồn là skill beta `setup-ts-deep-modules`. Matt ghi rõ skill beta có thể đổi hoặc biến mất.

Vấn đề: thống nhất bằng lời thì người và agent vẫn import thẳng vào ruột module. Phải có công cụ báo lỗi. Skill này dùng `dependency-cruiser`, một công cụ kiểm tra import cho JavaScript và TypeScript.

Bốn luật, vi phạm là lỗi:

1. Bên ngoài chỉ được import file nằm ở gốc package. Thư mục con là phần riêng.
2. File trong cùng package import nhau thoải mái.
3. Test cũng phải đi qua cửa chính, kể cả test của chính package đó.
4. Không được import vòng tròn.

Nên có vài cửa nhỏ, không nên gom hết vào một file export khổng lồ. Cài xong phải cố tình import sai, để chắc là luật báo lỗi thật.

**Nguồn không khớp nhau:** trang docs `codebase-design` nói skill beta này không kèm luật lint. Nhưng thư mục skill ở commit này có file config với đủ luật. File này tin vào code của skill.

**Đề xuất cho Dart, không phải lời Matt:** Dart đã có quy ước tương tự. Code trong `lib/src/` là phần riêng của package. Lint `implementation_imports` báo khi package khác import vào đó. Mặc định nó chỉ ở mức `info`, nên không chặn gì. Muốn chặn thì nâng mức trong `analysis_options.yaml`:

```yaml
analyzer:
  errors:
    implementation_imports: error
```

## 7. The /improve-codebase-architecture Skill

Skill này đi khảo sát, không sửa code. Kết quả là một file HTML trong thư mục tạm và một cuộc trò chuyện. Phải tự gõ lệnh, agent không tự chạy.

1. Chọn vùng để xem. Nếu mình không chỉ, nó đọc lịch sử commit để tìm chỗ hay sửa.
2. Đọc `GLOSSARY.md` và ADR, rồi cho subagent đi xem code.
3. Viết báo cáo. Mỗi candidate có file liên quan, vấn đề, hướng sửa, lợi ích và hình trước/sau.
4. Dừng lại và hỏi mình muốn đào sâu candidate nào.
5. Mình chọn xong thì nó chạy `grilling` để chốt thiết kế.

- **Câu hỏi hiệu quả nhất:** đưa spec sắp làm và hỏi "how can we make this change easy?".
- **Mỗi phiên một candidate.** Các candidate khác thì ghi thành ticket.
- **Đọc nhãn trên từng candidate:** Strong thì xem nghiêm túc, Worth exploring thì cân nhắc, Speculative thì bỏ qua được.
- **Nó gần như luôn tìm ra gì đó.** Nếu mọi candidate đều là Speculative, coi như không có vấn đề.
- **Không muốn bị hỏi nhiều:** nói trước "don't grill me, just show the report".
- **Từ chối vì lý do lâu dài:** cho nó ghi ADR, để lần sau không đề xuất lại.

## 8. /implement-spec For Refactors

Không có nguồn công khai nào nói riêng về việc dùng `/implement-spec` để refactor. Phần dưới ghép từ docs `implement-spec`, `to-tickets` và `to-spec`.

`/implement-spec` làm hết một spec trong một lần chạy:

1. Đọc các ticket và xem ticket nào chặn ticket nào.
2. Mỗi ticket không bị chặn có một subagent riêng, làm trong worktree riêng, theo `tdd`.
3. Gộp dần tất cả vào một **integration branch** (nhánh chung để gom code của các ticket).
4. Xong hết mới chạy `code-review` một lần, rồi một subagent sửa mọi lỗi tìm được.

**Refactor lan rộng** là đổi một thứ mà rất nhiều nơi đang dùng. `to-tickets` chia loại này thành 3 bước:

1. **Expand:** thêm cái mới bên cạnh cái cũ. Chưa có gì hỏng.
2. **Migrate:** chuyển nơi gọi sang cái mới theo từng nhóm. Mỗi nhóm là một ticket.
3. **Contract:** không còn ai dùng thì xóa cái cũ.

Những điều cần nhớ:

- Mẫu của `/to-spec` nặng về user story, nên không hợp với refactor. Matt khuyên viết vào phần implementation decisions và testing decisions.
- `/implement-spec` không dừng để hỏi về seam. Phải ghi seam vào spec hoặc ticket.
- Hai ticket cùng sửa một file chung thì phải cho ticket này chặn ticket kia.
- Đừng cho `code-review` chạy giữa chừng. Nó sẽ coi ticket chưa làm là lỗi.

## Nguồn

- codebase-design: [docs](https://github.com/mattpocock/skills/blob/main/docs/engineering/codebase-design.md), [skill](https://github.com/mattpocock/skills/blob/main/skills/engineering/codebase-design/SKILL.md), [DEEPENING.md](https://github.com/mattpocock/skills/blob/main/skills/engineering/codebase-design/DEEPENING.md), [DESIGN-IT-TWICE.md](https://github.com/mattpocock/skills/blob/main/skills/engineering/codebase-design/DESIGN-IT-TWICE.md)
- improve-codebase-architecture: [docs](https://github.com/mattpocock/skills/blob/main/docs/engineering/improve-codebase-architecture.md), [skill](https://github.com/mattpocock/skills/blob/main/skills/engineering/improve-codebase-architecture/SKILL.md)
- tdd: [docs](https://github.com/mattpocock/skills/blob/main/docs/engineering/tdd.md), [mocking.md](https://github.com/mattpocock/skills/blob/main/skills/engineering/tdd/mocking.md)
- [Skill beta setup-ts-deep-modules](https://github.com/mattpocock/skills/blob/main/skills/in-progress/setup-ts-deep-modules/SKILL.md)
- Refactor: [docs implement-spec](https://github.com/mattpocock/skills/blob/main/docs/engineering/implement-spec.md), [docs to-tickets, mục wide refactor](https://github.com/mattpocock/skills/blob/main/docs/engineering/to-tickets.md), [docs to-spec](https://github.com/mattpocock/skills/blob/main/docs/engineering/to-spec.md)
- [PR #533: ưu tiên khảo sát chỗ hay thay đổi](https://github.com/mattpocock/skills/pull/533)
- [Dart: đổi mức của lint](https://github.com/dart-lang/site-www/blob/main/src/content/tools/analysis.md)
- [Trang khóa học](https://www.aihero.dev/cohorts/software-factories-for-real-engineers-xdy1m)
