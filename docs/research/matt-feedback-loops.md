# Feedback loops theo Matt Pocock

File này viết tiếng Việt vì dành cho owner đọc và theo dõi. Agent cần luật gốc thì đọc skill `retro`, `code-review`, `diagnosing-bugs` và `tdd`. Phần nói về một dự án cụ thể đã được bỏ ra. File này chỉ giữ phần dùng chung được cho mọi repo.

- **Ngày lấy nguồn:** 2026-12-25, repo `mattpocock/skills`, commit `688f28b1`.
- **Thứ tự mục:** theo phần 06 "Feedback Loops" của khóa Software Factories for Real Engineers.
- **Giới hạn:** chưa ai xem video của khóa học. Nội dung lấy từ skill, trang docs, pull request và vài trang công khai trên aihero.dev.
- **Bài không có nguồn trực tiếp:** bài 1, 2, 4, 5, 6, 7 và 9. Mỗi mục đó ghi rõ phần nào là suy ra, và suy ra từ file nào.
- **File liên quan:** [matt-domain-modeling.md](matt-domain-modeling.md), [matt-wayfinder.md](matt-wayfinder.md).

## Từ cần nhớ

| Từ | Nghĩa |
| --- | --- |
| Automated check | Lệnh chạy ra đạt hoặc không đạt, không cần ai phán xét. Ví dụ: analyze, lint, test, build |
| Guardrail | Chỗ bắt buộc phải chạy check: pre-commit hook hoặc CI |
| Mechanical violation | Lỗi máy nhận ra được, như gọi API bị cấm hoặc đặt file sai chỗ |
| Judgement call | Lỗi phải đọc hiểu mới biết, như viết lệch phong cách của code xung quanh |
| Seam | Ranh giới public mà test đứng ở đó để quan sát, không chọc vào bên trong |

Từ điển của Matt khuyên đừng dùng "feedback loop" để chỉ automated check. Lý do là từ đó gộp cả check lẫn review vào làm một.

## 1. Making Bad Code (Nearly) Impossible

Không có nguồn công khai trùng tên bài này. Phần dưới suy ra từ skill `retro`, skill `software-factory` và từ điển AI Coding Dictionary.

Ý chính: khi agent làm sai, đừng chỉ sửa code. Hãy sửa môi trường để lần sau không sai kiểu đó được nữa.

`software-factory` kể ba cái phanh, đặt theo thứ tự:

1. **Automated checks:** type, lint và test. Lần chạy nào cũng phải qua.
2. **Automated review:** một phiên khác đọc diff, so với standards và ticket.
3. **Human review:** người đọc trước khi merge. Lỗi người bắt được sẽ thành check mới.

Khi check đỏ, agent đọc lỗi rồi tự sửa. Test lúc xanh lúc đỏ thì hại, vì agent sẽ sửa nhầm code đang đúng. Check xanh cũng chỉ nói rằng những điều được kiểm tra là đúng.

## 2. Pruning CODING_STANDARDS.md

Không có nguồn nào nói riêng về việc dọn file này. Phần dưới suy ra từ `retro` và mục Pruning của `writing-for-agents`.

**File này để làm gì, theo `retro`:**

- Reviewer đọc nó, không phải agent viết code. Agent viết code đã phải nhớ quá nhiều thứ. Reviewer chỉ nhận một diff nên còn chỗ.
- Nó chỉ chứa judgement call. Mechanical violation phải thành automated check.
- Không skill nào có sẵn file này. `retro` đề xuất tạo khi gặp luật đầu tiên cần nó.
- Khi file dài quá 1.000 dòng, chuyển chi tiết sang docs và để lại link.

**Cách xét từng dòng, theo `writing-for-agents`:**

1. Tool đã bắt lỗi này chưa? Rồi thì xóa. `code-review` cũng bỏ qua thứ tool đã kiểm tra.
2. Ý này đã nằm ở file khác chưa? Rồi thì giữ một chỗ.
3. Agent mở config hoặc chạy một lệnh là biết? Vậy thì xóa, vì bản chép sẽ cũ đi.
4. Dòng này còn đúng với code hiện tại không?
5. Bỏ dòng này thì agent có làm khác đi không? Không thì xóa cả câu.

`retro` không tự dọn check cũ. Luật nào hay báo lỗi trên code tốt thì mình phải tự bỏ.

## 3. Our First Automated Checks

Nguồn gần nhất là bài "Essential AI Coding Feedback Loops" trên aihero.dev và skill `retro`. Chưa rõ video có làm theo đúng các bước này không.

Bài viết đó dùng ví dụ TypeScript, theo thứ tự: kiểm tra type, viết unit test, rồi thêm pre-commit hook. Hook tự format code và chạy cả hai check. Check đỏ thì không commit được.

`retro` thêm hai điều:

- **Đọc check đang có trước.** Check có sẵn mà không ai gọi, hoặc hỏng mà không ai biết, thì việc cần làm là nối lại nó.
- **Repo không có guardrail là một lỗi riêng.** Tức là không có pre-commit hook, cũng không có CI chạy lint, type và test.

Đề xuất cho Dart, không phải của Matt: `flutter analyze` lo type và lint. `flutter test` lo test. `dart format` lo format.

## 4. Speeding Up Our Automated Checks

Không có nguồn công khai cho bài này. Hai ý gần nhất là:

- `diagnosing-bugs` có mục "Tighten the loop": giữ lại phần setup đã làm, bỏ phần khởi động không liên quan, thu hẹp phạm vi test. Một check 2 giây và ổn định tốt hơn hẳn check 30 giây lúc được lúc không.
- Docs của `tdd` khuyên viết browser test sau khi tính năng đã chạy. Loại test này quá chậm cho vòng viết test rồi viết code.

Đề xuất cho Flutter, không phải của Matt:

- Trong lúc code, chỉ chạy một file test: `flutter test <test_file>`.
- Trước khi tạo pull request, chạy analyze và test của phần vừa sửa. Không chạy cả monorepo.
- Melos 6 có `--diff=<ref>` để chỉ chạy package đã đổi. Chưa thử nó với submodule.

## 5. Writing A Custom Lint Rule

Không có bài công khai nào dạy viết lint rule. `retro` chỉ nói khi nào nên viết: lỗi là mechanical, và linter của repo là chỗ rẻ nhất để bắt nó. Nếu hook hoặc CI rẻ hơn thì dùng chúng.

`software-factory` có cách bật luật mới mà không phải sửa hết code cũ, gọi là **Ratchet task**:

1. Bật luật. File nào đang vi phạm thì đưa vào danh sách ngoại lệ.
2. Mỗi ngày lấy một file ra khỏi danh sách, sửa cho đạt, mở một pull request.
3. Danh sách trống là xong. File mới luôn phải đạt ngay từ đầu.

**Tool cho Dart** (đã xem trên pub.dev ngày 2026-12-25, chưa cài thử):

| Tool | Yêu cầu |
| --- | --- |
| Luật có sẵn trong `flutter_lints` | Không cần thêm gì. Nên thử trước |
| `custom_lint` 0.8.1 | Dart 3.0 trở lên |
| `analysis_server_plugin` 0.3.27 | Dart 3.13 trở lên |

Đề xuất: đừng viết custom lint rule vội. Bật luật có sẵn trước.

## 6. Mutation Testing

Mutation testing là cố tình làm hỏng code, rồi xem test có đỏ không. Test vẫn xanh nghĩa là nó không bảo vệ đoạn code đó.

Không có nguồn công khai nào của Matt nói về bài này. Đã tìm trên web một lần, không thấy. Có hai chỗ gần:

- `diagnosing-bugs` Phase 5: nếu làm hỏng code để ép test đỏ, phải `diff` với bản gốc trước khi tin kết quả. PR #1209 kể một agent chạy lệnh `sed` không sửa được gì, nhưng vẫn báo là đã kiểm tra.
- `tdd` cảnh báo test tính kết quả mong đợi giống hệt cách code tính. Loại test này luôn xanh. Giá trị mong đợi phải lấy từ nơi khác, như spec hoặc ví dụ tính tay.

**Tool cho Dart** (đã xem trên pub.dev, chưa chạy thử):

- `mutation_test` 1.8.1 cần Dart 3.0 trở lên. Nó nhận danh sách file, nên có thể chỉ chạy trên file vừa đổi. Chạy cả project có thể mất nhiều giờ.
- `dart_mutant` 0.2.2 cần Dart 3.11 trở lên.

Đề xuất: làm tay trước, không cần tool. Đổi một điều kiện, xem `git diff`, chạy test, rồi trả code về như cũ. Hợp nhất với logic mà sai là mất tiền hoặc mất dữ liệu.

## 7. Data Sources

Không có nguồn công khai cho riêng bài này. Skill thử nghiệm `ea` có một dòng "Data sources", kể ba thứ: log của process đang chạy, một database để test, và một trình duyệt để bấm và chụp màn hình.

`retro` nói cùng ý ở mục Information access: ghi log của dev server ra file, và cho agent quyền chỉ đọc vào dịch vụ bên ngoài. `diagnosing-bugs` nhắc phải che mật khẩu và token khi trích log.

**Dễ nhầm:** trong skill `software-factory`, chỗ sinh ra ticket gọi là Ticket source. Skill đó khuyên đừng gọi nó là "data source". Chưa rõ bài học dùng từ này theo nghĩa nào.

## 8. Diagnosing Bugs

Bài này có skill và docs riêng. Luật quan trọng nhất: chưa có lệnh làm lộ đúng bug thì chưa được đoán nguyên nhân.

| Phase | Làm gì | Xong khi |
| --- | --- | --- |
| 1. Feedback loop | Tạo một lệnh đỏ khi có bug, xanh khi hết bug | Đã chạy lệnh đó ít nhất một lần |
| 2. Reproduce, minimise | Bỏ dần từng thứ không cần | Bỏ thêm bất cứ thứ gì thì hết lỗi |
| 3. Hypothesise | Viết 3-5 giả thuyết, xếp hạng | Giả thuyết nào cũng có cách để chứng minh nó sai |
| 4. Instrument | Đặt breakpoint hoặc log, mỗi lần đổi một thứ | Mọi log tạm đều có tag như `[DEBUG-a4f2]` |
| 5. Fix | Viết test đỏ trước, rồi mới sửa | Test xanh, lệnh ở phase 1 cũng xanh |
| 6. Cleanup | Xóa log tạm và code thử | Commit ghi rõ giả thuyết nào đúng |

- **Lệnh tốt** thì chạy vài giây, lần nào cũng ra cùng kết quả, và agent tự chạy được.
- **Bug lúc có lúc không:** tăng tỉ lệ lỗi lên, ví dụ chạy lặp 100 lần. Không cần chờ tới khi tái hiện sạch.
- **Không tạo được lệnh:** agent phải dừng, kể đã thử gì, rồi xin log hoặc quyền truy cập.
- **Không có seam đúng để viết test:** ghi lại điều đó. Đừng viết test nông cho có.
- **Agent không hỏi trước khi sửa.** Muốn duyệt nguyên nhân trước thì phải nói ngay lúc gọi skill.
- **Fix xong:** chạy `/retro` trong cùng phiên, để hỏi điều gì đã có thể chặn bug này.

## 9. Verifying Frontend Apps

Không có trang nào của Matt nói riêng về bài này. Ý này chỉ xuất hiện rải rác:

- README kể ba loại feedback cần có: static type, quyền dùng trình duyệt, và automated test.
- Bài trên aihero.dev khuyên cho agent vào dev server đang chạy để tự xem giao diện.
- `diagnosing-bugs` gợi ý dùng script điều khiển trình duyệt để kiểm tra trang.

Với app Flutter, thứ tương đương là simulator, screenshot và log. Phần này là đề xuất, không phải của Matt:

1. Logic hiển thị thì viết widget test, vì nó nhanh và chạy được không cần máy ảo.
2. Thay đổi giao diện thì mở app trên simulator, chụp màn hình và đọc log.
3. Test tự bấm trên app thật thì để sau. `patrol` 4.12.0 cần Flutter 3.32 trở lên.

## Dấu hiệu làm đúng

- Lỗi lặp lại thì thành check, không thành thêm một dòng trong `AGENTS.md`.
- Agent đưa ra lệnh đỏ trước khi đưa ra giả thuyết.

## Nguồn

- `retro`: [docs](https://github.com/mattpocock/skills/blob/main/docs/engineering/retro.md), [skill](https://github.com/mattpocock/skills/blob/main/skills/engineering/retro/SKILL.md)
- `code-review`: [docs](https://github.com/mattpocock/skills/blob/main/docs/engineering/code-review.md), [skill](https://github.com/mattpocock/skills/blob/main/skills/engineering/code-review/SKILL.md)
- `diagnosing-bugs`: [docs](https://github.com/mattpocock/skills/blob/main/docs/engineering/diagnosing-bugs.md), [skill](https://github.com/mattpocock/skills/blob/main/skills/engineering/diagnosing-bugs/SKILL.md)
- `tdd`: [docs](https://github.com/mattpocock/skills/blob/main/docs/engineering/tdd.md), [skill](https://github.com/mattpocock/skills/blob/main/skills/engineering/tdd/SKILL.md)
- [Skill writing-for-agents, mục Pruning](https://github.com/mattpocock/skills/blob/main/skills/productivity/writing-for-agents/SKILL.md)
- [Skill software-factory](https://github.com/mattpocock/skills/blob/main/skills/in-progress/software-factory/SKILL.md) và [EXAMPLE-TASKS](https://github.com/mattpocock/skills/blob/main/skills/in-progress/software-factory/EXAMPLE-TASKS.md)
- [Skill ea, dòng Data sources](https://github.com/mattpocock/skills/blob/main/skills/in-progress/ea/SKILL.md)
- [README, mục "The Code Doesn't Work"](https://github.com/mattpocock/skills/blob/main/README.md)
- [PR #1209: kiểm tra mutation đã thật sự được áp dụng](https://github.com/mattpocock/skills/pull/1209)
- [Bài Essential AI Coding Feedback Loops](https://www.aihero.dev/essential-ai-coding-feedback-loops-for-type-script-projects)
- [Từ điển: Automated check](https://www.aihero.dev/ai-coding-dictionary/automated-check)
- Tool Dart: [custom_lint](https://pub.dev/packages/custom_lint), [analysis_server_plugin](https://pub.dev/packages/analysis_server_plugin), [mutation_test](https://pub.dev/packages/mutation_test), [dart_mutant](https://pub.dev/packages/dart_mutant), [patrol](https://pub.dev/packages/patrol), [bộ lọc của Melos](https://github.com/invertase/melos/blob/melos-v6.3.3/docs/filters.mdx)
- [Trang khóa học](https://www.aihero.dev/cohorts/software-factories-for-real-engineers-xdy1m)
