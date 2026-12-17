DD_SETUP_PAGE_END

systemctl daemon-reload
systemctl enable --now deepdistrict-setup
echo "DeepDistrict setup page ready: https://$HOST/"
