# Software Factory theo Matt Pocock

File này viết tiếng Việt vì dành cho owner đọc và theo dõi. Agent cần luật gốc thì đọc skill `software-factory` trong repo của Matt. Phần nói về một dự án cụ thể đã được bỏ ra. File này chỉ giữ phần dùng chung được cho mọi repo.

- **Ngày lấy nguồn:** 2026-12-25, repo `mattpocock/skills`, commit `688f28b1`. Phần sandbox lấy thêm từ repo `mattpocock/sandcastle`.
- **Thứ tự mục:** theo phần 07 "Software Factory Part One" (mục 1-9) và phần 08 "Part Two" (mục 10-19) của khóa Software Factories for Real Engineers.
- **Giới hạn:** chưa ai xem video của khóa học. Nội dung lấy từ skill, trang docs và pull request công khai của Matt.
- **Độ chắc chắn:** mỗi bài có dòng "Nguồn". Bài nào ghi "suy ra" thì nội dung thật của video có thể khác.
- **Phần 09 "Office Hours":** là buổi hỏi đáp trực tiếp, không có nội dung công khai.
- **File liên quan:** [matt-domain-modeling.md](matt-domain-modeling.md), [matt-wayfinder.md](matt-wayfinder.md).

## Từ cần nhớ

Software factory là một hệ thống agent biến ticket, pull request và lịch hẹn giờ thành code đã merge.

| Từ | Nghĩa |
| --- | --- |
| Task | Một loại việc, định nghĩa một lần và chạy nhiều lần. Ví dụ: explore, implement, review |
| Trigger | Sự kiện làm một run bắt đầu. Ví dụ: ticket được gắn label |
| Run | Một lần chạy của task, từ trigger tới lúc xong |
| Runner | Máy dùng một lần để chạy run. Chạy xong thì không giữ lại gì |
| Ticket tracker | Nơi chứa ticket, cũng là chỗ người và agent nói chuyện |
| Ticket source | Thứ nằm ngoài factory và tự tạo ra ticket. Ví dụ: nút góp ý trong app |
| Git host | Nơi chứa branch, pull request và review |
| Orchestrator | Phần nhận trigger, khởi động run và nhớ run nào đang chạy |
| Observability platform | Nơi xem bên trong một run đã xảy ra gì. Có thể bỏ trống |

Ba cái phanh của factory:

- **Automated checks:** type, lint, test. Máy tự chấm đúng hoặc sai.
- **Automated review:** một run riêng đọc diff mà không biết gì về lúc viết code.
- **Human review:** người thật đọc pull request trước khi merge.

## Part One

### 1. Our Factory's Goal

Nguồn: suy ra từ `SKILL.md` của `software-factory`.

Bắt đầu từ vấn đề đang gặp, không bắt đầu từ factory. Ví dụ: ticket không ai phân loại, pull request chờ review quá lâu, bug không ai đọc.

Matt coi mỗi trigger là một chân ga. Có ga mà không có phanh thì factory chỉ tạo ra nhiều code rác hơn.

Vì vậy mỗi lần chỉ thêm một trigger tự động, và cho chạy thưa lúc đầu. Người thật vẫn đọc mọi pull request cho tới khi các phanh đáng tin.

### 2. Sandboxing The Factory

Nguồn: suy ra từ docs của Sandcastle và `RUNNERS.md`.

Sandbox là hàng rào quanh agent, giới hạn những gì nó chạm tới được. Khi vắng người, agent phải tự chạy lệnh mà không hỏi. Không có hàng rào thì nó chạm được mọi thứ của tài khoản, kể cả SSH key và repo khác.

Sandcastle là thư viện TypeScript của Matt để chạy agent trong sandbox. Nó hỗ trợ container (Docker, Podman), sandbox có sẵn của macOS, và máy cloud như E2B.

### 3. Setting Up Secrets And Permissions

Nguồn: suy ra từ `GIT-HOSTS.md`, `RUNNERS.md` và docs của `wizard`.

- Cho run một danh tính riêng, ví dụ một GitHub App. Nhờ vậy phân biệt được việc của agent và việc của người.
- Cẩn thận với `GITHUB_TOKEN`, token có sẵn trong GitHub Actions. Thay đổi làm bằng token này không khởi động workflow tiếp theo, nên chuỗi run dừng mà không báo gì.
- Hỏi rõ secret tới runner bằng đường nào, và ai khác đọc được.
- Dùng `/wizard` cho bước chỉ người làm được. Agent viết script, còn người tự chạy, nên key không đi vào cuộc chat.

### 4. Running Your Own Coding Agent

Nguồn: suy ra từ `RUNNERS.md` và docs của Sandcastle.

- **Tự chạy:** gọi agent CLI trong CI, container hoặc VPS của mình. Phải tự dựng nhiều hơn, nhưng tự quyết được cách agent chạy.
- **Dùng trọn gói:** Claude Code cloud, Codex cloud hoặc Copilot coding agent. Ít phải dựng, nhưng phải theo cách của nhà cung cấp.

### 5. Your First Implementer

Nguồn: `EXAMPLE-TASKS.md` và docs của `implement`.

Implementer là task viết code cho một ticket đã rõ. Nó bắt đầu khi ticket được gắn label "ready". Nó code tới khi automated checks qua, mở draft pull request, rồi gọi automated review.

`/implement` là bản chạy tay: mỗi lần một ticket. Nó không đóng ticket và không mở pull request. Nếu một ticket tốn quá nhiều token, hãy chia nhỏ ticket đó.

### 6. Splitting Build From Review

Nguồn: `EXAMPLE-TASKS.md`, docs của `implement` và `retro`.

Agent vừa viết code xong sẽ thiên vị code của chính nó. Vì vậy review phải là một run riêng, với context mới.

Nếu review trượt, task rework chỉ sửa đúng những gì review đã nêu, rồi review lại. Phải đặt giới hạn số lần trượt. Quá số đó thì dừng và gắn label chờ người.

Luật code nên giao cho reviewer, không giao cho người viết. Reviewer chỉ nhận một cái diff nên còn nhiều chỗ để áp dụng luật.

### 7. Retro A Run

Nguồn: docs của `retro` và `EXAMPLE-TASKS.md`.

`/retro` đọc lại một phiên làm việc và tìm chỗ agent bị vất vả. Nó đề xuất sửa môi trường của agent, không sửa code. Mình chọn thì nó mới làm.

| Chuyện đã xảy ra | Cách sửa |
| --- | --- |
| Agent tìm file quá lâu | Thêm đường dẫn vào file nó vốn đã đọc |
| Lỗi mà tool bắt được | Thêm lint, test hoặc hook |
| Reviewer bỏ sót một lỗi cần phán đoán | Thêm luật vào `CODING_STANDARDS.md` |
| `AGENTS.md` quá dài | Chuyển bớt sang standards hoặc check |

Phiên chạy trơn tru thì không cần retro. Bản tự động trong factory cũng chỉ chạy cho một trên mười pull request đã merge.

### 8. Explore Before You Commit

Nguồn: `EXAMPLE-TASKS.md`, PR #1416 và docs của `triage`.

Explore là task kiểm tra ticket trước khi có ai viết code. Nó không bao giờ push.

1. So những gì ticket nói với code thật, và tái hiện lỗi nếu được.
2. Xếp ticket vào một nhóm: dễ làm, cần người quyết, hoặc không phải bug.
3. Ghi kết quả lên ticket cho implementer đọc.

Chỉ nhóm "dễ làm" mới đi tiếp sang implementer. Còn lại thì dừng và chờ người.

Bản chạy tay gần nhất là `/triage`. Skill này chỉ dành cho ticket do người khác tạo, không dùng cho ticket từ `/to-tickets`.

### 9. Chaining The Whole Factory

Nguồn: `SKILL.md`, `EXAMPLE-TASKS.md`. PR #1416 cho biết factory trong khóa học dùng GitHub Actions.

```text
ticket mới → explore → implementer → automated review ⇄ rework → người đọc → merge
```

Run này có thể gọi run kia bằng cách đổi ticket hoặc pull request, ví dụ gắn label. Run không bao giờ ngồi chờ người. Nó kết thúc, và thay đổi của người sẽ mở run mới.

## Part Two

### 10. What Infrastructure Do I Need?

Nguồn: `SKILL.md`. PR #1316 ghi rõ skill này được viết cho Part Two.

Cần điền 5 chỗ: ticket tracker, git host, orchestrator, runner và observability platform. Ticket source là phần thêm, có khi cần. Một sản phẩm có thể điền nhiều chỗ.

Ví dụ với bộ "tất cả trên GitHub": Issues là tracker, còn Actions vừa là orchestrator vừa là runner. Trang log của Actions đủ để theo dõi, nên không cần observability platform.

Matt khuyên mua dịch vụ có sẵn và tự viết các task.

### 11. Choosing Your Infrastructure

Nguồn: bốn file khảo sát trong skill `software-factory`, làm vào tháng 10/2026. Giá và giới hạn đổi nhanh, nên phải tra lại trước khi chọn.

| Runner | Hợp khi |
| --- | --- |
| CI runner | Mọi trigger là sự kiện của git host hoặc đồng hồ |
| MicroVM API | Đã có orchestrator riêng, cần nhiều run ngắn chạy song song |
| Agent trọn gói | Muốn ít phải dựng nhất |
| Worker tự host cho agent trọn gói | Run phải vào mạng nội bộ |
| VPS hoặc container riêng | Run dài, nặng, chạy đều |

MicroVM là máy ảo rất nhỏ, bật lên trong khoảng một giây. Có thể trộn: review chạy trên CI rẻ, implementer chạy trên microVM.

### 12. Whiteboard Your Own Tasks

Nguồn: `SKILL.md`, mục "Question every task". Skill `loop-me` có cách hỏi tương tự.

Với mỗi task, trả lời đủ 5 câu:

1. Cái gì khởi động nó?
2. Nó làm gì, đọc và ghi ở đâu?
3. Nó gọi tiếp cái gì?
4. Người vào lại ở chỗ nào?
5. Cái gì ngăn hai run làm trùng một việc?

Với mỗi ticket source, hỏi thêm: cái gì ngăn nó tạo hai ticket giống nhau?

`loop-me` thêm một ý hay: đẩy lúc hỏi người càng muộn càng tốt. Agent chuẩn bị sẵn mọi thứ, rồi mới hỏi một lần bằng bản tóm tắt ngắn.

### 13. Improve Codebase Architecture

Nguồn: docs của `improve-codebase-architecture` và `EXAMPLE-TASKS.md`.

Skill này tìm các module nông, tức là module mà cách gọi phức tạp gần bằng phần code bên trong. Nó tạo một báo cáo HTML và không sửa code. Mỗi phiên chỉ chọn một đề xuất.

Hiệu quả nhất là đưa nó spec sắp làm và hỏi: "how can we make this change easy?". Nếu mọi đề xuất đều ghi `Speculative` thì coi như không có gì.

Trong factory, nó chạy mỗi đêm và gom kết quả vào một ticket. Người chọn rồi mới có run tiếp theo.

### 14. The Ratchet

Nguồn: `EXAMPLE-TASKS.md`.

Ratchet là bánh cóc, chỉ quay được một chiều. Ở đây nghĩa là luật chỉ siết chặt thêm, không nới ra.

1. Bật một luật lint mới. File nào chưa đạt thì đưa vào danh sách ngoại lệ.
2. Mỗi ngày một run lấy một file ra khỏi danh sách, sửa cho đạt, rồi mở pull request nhỏ. Danh sách trống thì xong.

Đề xuất cho Dart, không phải ý của Matt: dùng dòng `// ignore_for_file: <tên luật>` làm danh sách ngoại lệ. Mỗi lần xóa một dòng rồi sửa file đó.

### 15. The Morning Rebase

Không tìm thấy nguồn công khai. Repo skill không có task nào như vậy, và một lần tìm trên web cũng không ra. File này không đoán nội dung bài.

### 16. The Slow-Query Monitor

Nguồn: `EXAMPLE-TASKS.md`, mục "Production problems are found late". Nguồn chỉ có một đoạn ngắn, không nói cách dựng.

Monitor là một ticket source. Nó theo dõi query chậm hoặc tỉ lệ lỗi trên production. Mỗi vấn đề là một ticket.

Gặp lại vấn đề cũ thì nó comment vào ticket đang mở, không tạo ticket mới. Đã merge bản sửa mà vẫn còn lỗi thì nó mở lại ticket.

### 17. Prototyping

Nguồn: docs của `prototype`.

Prototype là code bỏ đi, viết ra để trả lời đúng một câu hỏi. Dùng khi nói chuyện mãi không chốt được. Hai kiểu prototype đã ghi ở mục 6 của [matt-wayfinder.md](matt-wayfinder.md).

Câu trả lời được ghi vào chỗ lâu dài. Code nằm trên branch `prototype/<name>` và không bao giờ merge. Nguồn không nói bài này gắn prototype vào factory ra sao.

### 18. Implement Spec

Nguồn: docs của `implement-spec`.

`/implement-spec` làm cả một spec trong một lần chạy. Mỗi ticket có một subagent và một worktree riêng. Mọi thứ gộp về một integration branch, tức là branch chung, rồi review một lần ở cuối.

- **Đánh đổi:** không còn đọc từng ticket, chỉ đọc branch chung ở cuối.
- **Hay bị đụng nhau:** hai ticket cùng sửa một file dùng chung. Hãy cho ticket này chặn ticket kia.
- **Vòng review kéo dài:** từng có người mất khoảng 4 giờ. Thấy review rộng lần thứ hai thì bảo nó dừng.
- **Khi không có người trông:** Matt nói một script cố định nhanh hơn, rẻ hơn và ổn định hơn agent điều phối.

### 19. Wrapping Up

Không tìm thấy nguồn công khai.

## Nguồn

- [Skill software-factory, gồm EXAMPLE-TASKS và bốn file khảo sát](https://github.com/mattpocock/skills/tree/main/skills/in-progress/software-factory)
- [Skill loop-me](https://github.com/mattpocock/skills/blob/main/skills/in-progress/loop-me/SKILL.md)
- [Docs implement](https://github.com/mattpocock/skills/blob/main/docs/engineering/implement.md) và [implement-spec](https://github.com/mattpocock/skills/blob/main/docs/engineering/implement-spec.md)
- [Docs retro](https://github.com/mattpocock/skills/blob/main/docs/engineering/retro.md), [triage](https://github.com/mattpocock/skills/blob/main/docs/engineering/triage.md) và [wizard](https://github.com/mattpocock/skills/blob/main/docs/engineering/wizard.md)
- [Docs prototype](https://github.com/mattpocock/skills/blob/main/docs/engineering/prototype.md) và [improve-codebase-architecture](https://github.com/mattpocock/skills/blob/main/docs/engineering/improve-codebase-architecture.md)
- [PR #1316: thêm skill software-factory cho Part Two](https://github.com/mattpocock/skills/pull/1316)
- [PR #1416: explore để lại kết quả trên ticket](https://github.com/mattpocock/skills/pull/1416)
- [Sandcastle: vì sao cần sandbox](https://github.com/mattpocock/sandcastle/blob/main/docs/guide/why-sandcastle.md) và [các kiểu sandbox](https://github.com/mattpocock/sandcastle/blob/main/docs/guide/kinds-of-sandbox.md)
- [Trang khóa học](https://www.aihero.dev/cohorts/software-factories-for-real-engineers-xdy1m)
