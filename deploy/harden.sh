#!/bin/sh
# Ubuntu sunucuda temel güvenlik: güvenlik duvarı, otomatik güncelleme, deneme saldırısı engeli.
# root olarak, SSH anahtarınızla giriş yaptıktan SONRA çalıştırın. SSH portu değiştirdiyseniz SSH_PORT verin.
set -eu
SSH_PORT="${SSH_PORT:-22}"
[ "$(id -u)" -eq 0 ] || { echo "root olarak çalıştırın"; exit 1; }
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y ufw fail2ban unattended-upgrades

ufw default deny incoming
ufw default allow outgoing
ufw allow "$SSH_PORT"/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable

systemctl enable --now fail2ban
dpkg-reconfigure -f noninteractive unattended-upgrades

if [ -s /root/.ssh/authorized_keys ] || ls /home/*/.ssh/authorized_keys >/dev/null 2>&1; then
  sed -i 's/^#\?PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
  sed -i 's/^#\?PermitRootLogin.*/PermitRootLogin prohibit-password/' /etc/ssh/sshd_config
  systemctl reload ssh || systemctl reload sshd || true
  echo "SSH: parola ile giriş kapatıldı (anahtar bulundu)."
else
  echo "UYARI: SSH anahtarı bulunamadı, parola girişi AÇIK bırakıldı. Anahtar ekleyip bu betiği tekrar çalıştırın."
fi

echo
echo "Dışarıya dinleyen portlar (yalnızca SSH, 80 ve 443 olmalı):"
ss -tlnH | awk '{print $4}' | grep -v '^127\.\|^\[::1\]' | sort -u
echo
echo "NOT: Docker, yayımladığı portları güvenlik duvarını atlayarak açar. Yukarıda başka port görürseniz docker-compose dosyalarını kontrol edin."
