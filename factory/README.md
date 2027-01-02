# Software factory: bản thử nghiệm

**PROTOTYPE.** Nằm trên branch `prototype/software-factory`, không merge vào `main`.

Câu hỏi cần trả lời: chain trong [matt-software-factory.md](../docs/research/matt-software-factory.md) có đưa được một ticket thật của repo này tới một draft PR đáng review không?

```text
ticket → explore → implement → review ⇄ rework → người đọc → merge
```

## Chạy

```bash
node factory/factory.mjs start 110   # dry run: đưa ticket 110 vào và chạy tới khi cần người
```

Dry run chỉ đọc ticket thật. Label, comment, push và PR đều nằm trong `factory/.state/`:

- `state.json`: ticket, PR giả lập, comment
- `origin.git`: branch mà factory đã push. Xem bằng `git -C factory/.state/origin.git diff main <branch>`
- `runs/`: mỗi run một file, có thời gian, chi phí và câu trả lời của agent

Muốn làm lại từ đầu thì xóa thư mục `factory/.state/`.

Chạy thật trên GitHub:

```bash
node factory/factory.mjs setup --live   # tạo 6 label factory:*
node factory/factory.mjs watch --live   # mỗi phút tìm label một lần
```

Gắn `factory:explore` lên một ticket để khởi động. Với `--live`, factory ghi comment, push branch và mở draft PR thật. Nó không bao giờ merge.

## Kết quả thử (2027-01-02)

| Ticket | Loại | Thời gian | Chi phí | Kết quả |
| --- | --- | --- | --- | --- |
| #110, dry run | Sửa chữ trong manifest và README | 126 giây | $1.01 | Review pass ngay lần đầu |
| #109, dry run | Lỗi bảo mật, có code và test | 130 giây | $1.06 | Review pass ngay lần đầu |
| #110, `--live` | Như trên, chạy thật trên GitHub | 153 giây | $0.69 | Draft PR #114, review pass |

Cả hai ticket đã được triage kỹ từ trước, nên đây là trường hợp dễ. Vòng rework và các giới hạn mới chỉ được thử bằng agent giả.

## Eval

Eval chạy chính các task của factory trên 26 đề lấy từ lịch sử repo này, rồi chấm bằng code, không dùng LLM để chấm.

```bash
node factory/eval/eval.mjs --check          # kiểm tra đề, không gọi agent, khoảng 2 phút
node factory/eval/eval.mjs review           # chỉ chạy các đề có chữ "review" trong id
node factory/eval/eval.mjs                  # chạy hết, khoảng 5 phút và $11
node factory/eval/eval.mjs rework --repeat 3
```

Chạy lại sau mỗi lần sửa prompt trong `factory/tasks/`, hoặc đổi model bằng `FACTORY_MODEL`. Kết quả nằm trong `factory/.state/eval/`.

| Đo gì | Đáp án lấy từ đâu | Lần đầu (2027-01-02) |
| --- | --- | --- |
| explore dừng khi ticket chưa làm được | Ticket còn thiếu quyết định, hoặc đã làm xong | 6/6 |
| explore cho chạy khi ticket đã rõ | Ticket đã làm xong và merge, hoặc đã triage | 4/4 |
| explore xếp đúng nhóm | Như trên | 9/10 |
| review tìm ra bug đã biết | 4 bug thật mà review ngày trước tìm ra, 3 bug cài vào | 7/7 |
| review không báo động giả | PR đã merge hoặc đang mở | 4/4 |
| implement làm đúng | Hidden test, agent không thấy | 3/3 |
| rework sửa đúng | Hidden test, agent không thấy | 2/2 |

Giới hạn khi đọc con số này:

- Mỗi đề mới chạy một lần, và số đề ít. Điểm gần tối đa nghĩa là bộ đề bắt được lúc factory tệ đi, nhưng chưa cho biết nó giỏi tới đâu.
- `CODING_STANDARDS.md` được viết sau bug #81 và #85 và mô tả đúng loại bug đó. Hai đề này dễ hơn thực tế.
- Hai đề implement #104 và #109 có ticket viết rất kỹ. Chưa có đề nào với ticket dài hoặc mơ hồ.

Thêm đề: thêm một mục vào `eval/cases.mjs`, rồi chạy `--check` với id đó. Đề review phải qua được test bình thường, và hidden test phải fail trước khi sửa, pass với đáp án đúng. Mỗi khi người đọc PR tìm ra lỗi mà review bỏ sót, hãy biến nó thành một đề.

## Năm chỗ cần điền

| Chỗ | Bản này dùng |
| --- | --- |
| Ticket tracker | GitHub Issues |
| Git host | GitHub |
| Orchestrator | `factory.mjs`, một script cố định, chạy từng run một |
| Runner | Một clone tạm trên máy Mac, xong thì xóa |
| Observability platform | Không có. Đọc `factory/.state/runs/` |

## Năm câu hỏi cho mỗi task

| Task | Khởi động bởi | Làm gì | Gọi tiếp | Người vào lại khi |
| --- | --- | --- | --- | --- |
| explore | label `factory:explore` trên ticket | So ticket với code, ghi comment | implement nếu `easy` | `human` hoặc `invalid` |
| implement | label `factory:implement` trên ticket | Code, chạy checks, mở draft PR | review | Thiếu quyết định, hoặc checks vẫn fail sau 2 lần sửa |
| review | label `factory:review` trên PR | Đọc diff với context mới, ghi comment | rework nếu fail | Pass, hoặc fail lần thứ 3 |
| rework | label `factory:rework` trên PR | Chỉ sửa điều review đã nêu | review | Không sửa được |

Chống làm trùng: mỗi lúc chỉ có một process, label đổi sang `factory:running` trước khi chạy, và implement dừng nếu ticket đã có người nhận hoặc có branch.

## Hàng rào

- Agent chạy trong sandbox của Claude Code: không có network, không đọc được thư mục home (trừ cấu hình git), chỉ ghi được trong clone tạm.
- Agent không push và không gọi `gh`. Script làm hết các việc đó.
- Script tự chạy lại typecheck, test và build, không tin lời agent.
- Run sửa `.github/`, `.claude/` hoặc `factory/` thì không được push.
- Repo public, nên ticket của người lạ không tới agent, và comment của người lạ bị bỏ qua.

## Chưa có

- Chạy trên GitHub Actions. Cần một secret cho agent và một GitHub App, vì thay đổi bằng `GITHUB_TOKEN` không khởi động workflow tiếp theo.
- Retro, ratchet, monitor và architecture task.
- `watch --live` chưa được chạy thử. Danh sách theo label của GitHub trả kết quả trễ, nên một chain tự đi tiếp và không hỏi lại danh sách đó.
