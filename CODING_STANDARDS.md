# Coding standards

`/code-review` reads this file. It holds only what a check cannot catch. When a check can catch it, add the check and delete the rule here.

## Code that writes or deletes files of the user

Tests passed on this kind of code while it still lost files (#81, #82, #85). Run the real code in a temporary home folder and try each case:

- **Link:** the file, its folder or a parent folder is a link. Everything behind the link stays as it was.
- **Changed by the user:** the file differs from the one that the plugin ships. The code asks first.
- **Changed during the question:** the file changes after the question opens. A yes covers only the version that the user saw.
- **Other files:** the folder also holds files that the plugin did not write. They stay, and the user is told.

Commands in a README that write or delete files go through the same cases.
