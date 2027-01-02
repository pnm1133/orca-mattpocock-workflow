# Review theo Matt Pocock

File này viết tiếng Việt vì dành cho owner đọc và theo dõi. Agent cần luật gốc thì đọc skill `pr`, `code-review` và `retro`. Phần nói về một dự án cụ thể đã được bỏ ra. File này chỉ giữ phần dùng chung được cho mọi repo.

- **Ngày lấy nguồn:** 2026-12-25, repo `mattpocock/skills`, commit `688f28b1`.
- **Bản harness đang ghim (2026-12-26):** commit `3e16bfae`, cũ hơn bản trong file này. Việc bỏ giới hạn 400 từ (PR #1605) chưa có trong bản đó.
- **Thứ tự mục:** theo phần 04 "Review" của khóa Software Factories for Real Engineers.
- **Giới hạn:** chưa ai xem video của khóa học. Nội dung lấy từ skill, trang docs, pull request và từ điển công khai của Matt. Ba bài thực hành (mục 3, 5, 7) không có nguồn riêng.
- **File liên quan:** [matt-domain-modeling.md](matt-domain-modeling.md), [matt-wayfinder.md](matt-wayfinder.md).

## Từ cần nhớ

| Từ | Nghĩa |
| --- | --- |
| Automated check | Máy kiểm tra, cùng một code luôn ra cùng một kết quả. Ví dụ: `flutter analyze`, test |
| Automated review | Một agent khác đọc diff rồi nhận xét |
| Human review | Người thật đọc diff rồi tự đánh giá |
| Two-way door | Thay đổi dễ quay lại, chỉ cần revert |
| One-way door | Thay đổi khó hoặc không thể quay lại |
| Blast radius | Những chỗ có thể hỏng nếu thay đổi này sai |
| Fixed point | Mốc để so diff, ví dụ một branch hoặc một commit |

## 1. The Three Kinds Of Review

Không có nguồn công khai của đúng bài này. Phần dưới **suy ra** từ mục "Human review" trong từ điển của Matt và skill `software-factory`. Cả hai nơi đều chia thành ba lớp giống nhau.

| Lớp | Bắt được gì |
| --- | --- |
| Automated check | Lỗi máy móc: sai kiểu, sai lint, test fail |
| Automated review | Lỗi mô tả được bằng lời: sai quy ước, thiếu yêu cầu trong ticket |
| Human review | Điều chỉ người mới phán được: có nên làm việc này không, cách làm có hợp không |

- **Đọc tóm tắt không phải là review.** Tóm tắt do chính bên được review viết ra. Phải đọc diff hoặc file đã đổi.
- **Review sớm thì rẻ hơn.** Đọc plan trước khi làm chỉ mất vài phút. Đọc cả một branch đã xong thì lâu hơn nhiều.
- **Ba lớp là ba cái phanh.** Skill `software-factory` coi mỗi việc chạy tự động là một chân ga. Có ga mà không có phanh thì chỉ ra code kém nhanh hơn.
- **Lớp sau nuôi lớp trước.** Lỗi người bắt được nên biến thành check mới, hoặc thành luật cho agent review.

## 2. The PR Skill

`pr` quy định một PR body trông như thế nào. Nó không push, không mở PR và không review code.

| Mục | Phải có gì |
| --- | --- |
| Summary | Một hình nhỏ cho thấy điều đã đổi: pseudocode, cây gọi hàm, cây widget, cây file, Mermaid hoặc diff rút gọn |
| Evidence | Trước và sau. Tốt nhất là ảnh màn hình, sau đó là test từng fail nay pass |
| Merge Danger | One-way hay two-way door, và blast radius |

- **Không mở đầu dài dòng.** Body bắt đầu ngay từ Summary. Thường chỉ cần một hình.
- **"Test xanh hết" chưa phải Evidence.** Phải có trạng thái trước và trạng thái sau.
- **Door cho biết nên đọc kỹ ở đâu.** Two-way và blast radius nhỏ thì đọc lướt. One-way thì đọc chậm.
- **Đừng tin ngay lời agent.** Agent viết code cũng là agent tự chấm door. Revert commit không lấy lại được dữ liệu đã gửi đi.

Matt khuyên ghi sẵn trong repo những thay đổi luôn là one-way door. Agent đọc danh sách đó trước khi tự chấm.

## 3. Running The PR Skill

Bài này là bài thực hành và không có nguồn công khai. Không rõ video làm trên ví dụ nào. Những điểm sau lấy từ trang docs của `pr`:

1. Review code trước, viết PR body sau. PR body phải mô tả phần diff đã được review.
2. Đưa ticket hoặc spec cho agent, đừng chỉ đưa diff. Nhìn diff không thôi thì khó biết có quay lại được không.
3. PR đổi nhiều sau review thì bảo agent viết lại body. Skill không tự cập nhật.
4. Repo có PR template riêng thì phải ghi rõ dùng cái nào. Skill không tự tìm template của repo.
5. PR body quá dài vì diff quá lớn thì phải chia PR. Skill không chia hộ.

## 4. The /code-review Skill

`/code-review` đọc diff từ một fixed point rồi chấm theo hai trục. Mỗi trục là một subagent riêng, không thấy nhận xét của nhau.

| | Standards | Spec |
| --- | --- | --- |
| Câu hỏi | Code có viết đúng cách của repo không? | Code có làm đúng điều ticket yêu cầu không? |
| Đọc gì | File quy ước của repo, cộng 12 code smell | Issue hoặc spec gốc |
| Mỗi lỗi phải kèm | Tên file và luật bị phạm, hoặc tên smell và đoạn code | Dòng spec liên quan |

Code smell là dấu hiệu code có thể khó sửa về sau, ví dụ một đoạn logic bị lặp ở hai nơi. Smell chỉ là gợi ý. Quy ước của repo luôn thắng smell.

Hai báo cáo để riêng, không gộp và không chọn lỗi nặng nhất chung. Code rất sạch vẫn có thể làm sai yêu cầu, và gộp lại sẽ che mất điều đó.

Skill tìm spec theo thứ tự: số issue trong commit, đường dẫn được đưa vào, file trong `docs/`, `specs/` hoặc `.scratch/`, rồi mới hỏi. Không có spec thì nó bỏ trục Spec và nói rõ.

**Khác với bản có sẵn của Claude Code:** Claude Code cũng có lệnh `/code-review`, nhưng bản đó đi săn bug. Bản của Matt chỉ xét quy ước và spec. Cài bằng cách chép skill thì bản của Matt thắng.

## 5. Testing Out The Code Review Skill

Bài này là bài thực hành và không có nguồn công khai. Phần dưới lấy từ trang docs của `code-review`:

- **Chạy ở phiên mới.** Agent vừa viết code xong sẽ tin vào chính giả định của nó.
- **Coi kết quả là gợi ý.** Subagent có thể chỉ sai chỗ hoặc nói quá. Đọc phần trích dẫn rồi mới sửa.
- **Đừng chạy tới khi hết lỗi.** Mỗi lần chạy sẽ ra lỗi mới. Sửa lỗi có luật rõ ràng rồi dừng.
- **Review từng ticket, rồi thêm một lần cuối.** Lần cuối bắt lỗi do nhiều ticket đụng nhau.
- **Để ý số agent.** Có lỗi chưa sửa: subagent tự gọi lại `/code-review` và sinh thêm agent. Đã có người gặp hơn 50 agent.

Ba thay đổi gần đây đáng biết:

1. Skill đọc cả file chưa commit và file mới (PR #1532). Trước đây nó chỉ đọc commit.
2. Bỏ giới hạn 400 từ cho mỗi báo cáo (PR #1605). Với diff lớn, giới hạn này làm rơi lỗi mà không báo.
3. `/implement` commit trước rồi mới review, và commit phần sửa sau (PR #1478). Trang docs của `implement` vẫn ghi thứ tự cũ.

## 6. Why Retro

Không có nguồn công khai của đúng bài này. Phần dưới **suy ra** từ trang docs của `retro` và PR #1083.

`/retro` nhìn lại một phiên làm việc và hỏi: điều gì trong repo đã để lỗi xảy ra? Nó đề xuất sửa môi trường của agent, không sửa code. Môi trường ở đây là docs, check, quy ước và công cụ.

| Chuyện đã xảy ra | Cách sửa |
| --- | --- |
| Agent tìm mãi mới ra file | Thêm một dòng chỉ đường trong file agent vẫn đọc |
| Lỗi mà máy bắt được | Thêm automated check |
| Agent review bỏ sót lỗi cần phán đoán | Thêm luật vào `CODING_STANDARDS.md` |
| `AGENTS.md` quá dài | Chuyển bớt luật sang check hoặc quy ước review |
| Có dòng hướng dẫn chẳng thay đổi gì | Xóa |
| Lệnh tốn nhiều token mà ít kết quả | Rút gọn hoặc thay công cụ |
| Agent thiếu thông tin | Mở thêm quyền đọc, ví dụ ghi log ra file |

Hai ý chính:

1. **Lỗi máy móc thì làm check, đừng viết luật.** Check có thể fail và chặn lại. Một câu trong docs thì không chặn được ai.
2. **Quy ước code là việc của agent review.** Agent viết code đã phải nhớ quá nhiều thứ. Agent review chỉ nhận diff nên còn chỗ để áp luật.

Vì vậy đừng thêm luật vào `CLAUDE.md` mỗi khi agent sai. File đó được nạp vào mọi phiên, kể cả phiên không liên quan.

## 7. Trying Out Retro

Bài này là bài thực hành và không có nguồn công khai. Cách dùng theo trang docs của `retro`:

1. Chạy sau một phiên khó. Phiên suôn sẻ thì gần như không có gì để học.
2. Gõ `/retro` ngay trong phiên đó, trước khi `/clear`. Agent không tự chạy skill này.
3. Phiên đã quá dài thì mở phiên mới, rồi chỉ cho nó log của phiên cũ.
4. Đọc danh sách đề xuất và tự chọn. Skill không sửa gì khi chưa được chọn.
5. Bỏ đề xuất nào không chỉ ra được khoảnh khắc cụ thể trong phiên.

Điểm yếu lớn nhất: `/retro` chỉ thấy một phiên. Nó không biết một check cũ đã hết tác dụng hay đang báo sai liên tục. Việc dọn check cũ vẫn là của người.

## Dấu hiệu làm đúng

- Đọc Summary là biết PR đổi gì, chưa cần mở diff.
- Báo cáo review có hai phần riêng, và lỗi nào cũng kèm trích dẫn.
- Một lỗi máy móc chỉ xảy ra một lần, vì lần sau đã có check chặn.
- `AGENTS.md` ngắn dần theo thời gian.

## Nguồn

- [Docs pr](https://github.com/mattpocock/skills/blob/main/docs/engineering/pr.md) và [skill pr](https://github.com/mattpocock/skills/blob/main/skills/engineering/pr/SKILL.md)
- [Docs code-review](https://github.com/mattpocock/skills/blob/main/docs/engineering/code-review.md) và [skill code-review](https://github.com/mattpocock/skills/blob/main/skills/engineering/code-review/SKILL.md)
- [Docs retro](https://github.com/mattpocock/skills/blob/main/docs/engineering/retro.md) và [skill retro](https://github.com/mattpocock/skills/blob/main/skills/engineering/retro/SKILL.md)
- [Docs implement](https://github.com/mattpocock/skills/blob/main/docs/engineering/implement.md) và [skill implement](https://github.com/mattpocock/skills/blob/main/skills/engineering/implement/SKILL.md)
- [Skill software-factory: ba cái phanh](https://github.com/mattpocock/skills/blob/main/skills/in-progress/software-factory/SKILL.md)
- [Từ điển AI Hero: Human review](https://www.aihero.dev/ai-coding-dictionary/human-review)
- [PR #1083: retro ưu tiên check thay vì viết luật](https://github.com/mattpocock/skills/pull/1083)
- [PR #1478: implement commit trước khi review](https://github.com/mattpocock/skills/pull/1478)
- [PR #1532: code-review đọc cả file chưa commit](https://github.com/mattpocock/skills/pull/1532)
- [PR #1605: bỏ giới hạn 400 từ](https://github.com/mattpocock/skills/pull/1605)
- [Trang khóa học](https://www.aihero.dev/cohorts/software-factories-for-real-engineers-xdy1m)
