# Cài plugin MattWorkflow bản fork ở máy ở nhà

Làm xong, Orca ở nhà sẽ chạy plugin từ code trong bản fork `pnm1133/orca-mattpocock-workflow`. Các lệnh dưới đây dành cho macOS.

## 1. Kiểm tra công cụ

```bash
node -v          # cần v22 trở lên
pnpm -v          # máy đã test dùng 10.25.0
gh --version
orca --version   # cần 1.4.248 trở lên
```

Nếu thiếu công cụ nào:

```bash
brew install node pnpm gh
```

Nếu máy báo không tìm thấy `orca`, dùng đường dẫn đầy đủ:

```bash
/Applications/Orca.app/Contents/Resources/bin/orca --version
```

Mở app Orca trước khi chạy các lệnh `orca plugin`.

## 2. Đăng nhập GitHub

```bash
gh auth login
gh auth status   # account đang active phải là pnm1133
```

## 3. Clone bản fork

```bash
mkdir -p ~/Documents/GitHub
cd ~/Documents/GitHub
gh repo clone pnm1133/orca-mattpocock-workflow
cd orca-mattpocock-workflow
git remote -v    # phải thấy origin (bản fork) và upstream (repo gốc)
```

## 4. Build

```bash
pnpm install
pnpm build:release
git status -sb   # không được có file nào bị sửa
```

`pnpm install` làm đổi vài file trong `dist/`. `pnpm build:release` trả chúng về như cũ.

## 5. Tắt bản gốc (nếu máy đó đã cài)

```bash
orca plugin list
```

Nếu danh sách có `cnzgray.mattpocock-workflow`, tắt nó để không bị 2 panel trùng tên:

```bash
orca plugin disable cnzgray.mattpocock-workflow
```

## 6. Load bản fork vào Orca

```bash
orca plugin dev load .
```

Lần đầu, Orca chặn lại và in ra danh sách quyền. Plugin này được chạy code trên máy bằng account của bạn, nên đọc qua danh sách trước.

Đồng ý thì chạy lại đúng lệnh mà Orca in ra, có dạng:

```bash
orca plugin dev load . --approve <mã Orca in ra>
```

## 7. Kiểm tra

```bash
orca plugin list
orca plugin open local.mattpocock-workflow --panel tickets
```

Cài đúng thì:

- `local.mattpocock-workflow` có chữ `dev` và không bị `disabled`.
- Panel MattWorkflow hiện ở sidebar bên phải.

Sau đó mở tab **Environment** trong panel. Mục nào báo lỗi thì làm theo cách sửa ghi ngay ở mục đó.

## Sync giữa 2 máy

Trước khi rời máy vừa sửa code:

```bash
pnpm build:release
git add -A
git commit -m "<nội dung sửa>"
git push
```

Khi qua máy kia:

```bash
git pull
```

Orca tự reload sau khi pull. Nếu `package.json` có đổi, chạy thêm `pnpm install` và `pnpm build:release`.

Lấy cập nhật từ repo gốc:

```bash
git fetch upstream
git merge upstream/main
git push
```

Cài đặt trên panel như ngôn ngữ hay bộ lọc nằm riêng ở từng máy, không sync theo.

## Lỗi hay gặp

| Triệu chứng | Cách sửa |
| --- | --- |
| Sửa code mà panel không đổi | Chạy `pnpm build`, sau đó `orca plugin dev reload .` |
| Orca đòi approve lại | Bản mới xin thêm quyền hoặc thêm command. Đọc rồi chạy lệnh `--approve` mà Orca in ra |
| Không thấy panel dù đã load | Chạy `orca plugin system on`, rồi xem `orca plugin logs local.mattpocock-workflow` |
| Panel không đọc được ticket | Chạy `gh auth status`, rồi xem tab **Environment** |

## Quay về bản gốc

```bash
orca plugin dev unload .
orca plugin enable cnzgray.mattpocock-workflow
```

Nếu lệnh `enable` đòi approve, chạy lại lệnh có `--approve` mà Orca in ra.
