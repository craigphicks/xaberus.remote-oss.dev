chmod +x initial-one-time-setup-script.sh 
./initial-one-time-setup-script.sh 
ls -alt
./install.sh 
./dev-helper.sh patch
./dev-helper.sh build
ls -alt 
mv initial-one-time-setup-script.sh ..
git init 
git branch -m main
git status
git add .gitignore 
git commit -m "initial commit"
