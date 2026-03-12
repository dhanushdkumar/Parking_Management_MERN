# Fix Owner Dashboard Update on Lot Approval

## Tasks
- [x] Modify backend route `/api/lots/:id/status` to emit socket event to lot owner when status changes
- [x] Update OwnerDashboard.tsx to listen for socket events and reload data when lot is approved
- [x] Update AdminDashboard.tsx to listen for status changes (optional)
- [x] Test the real-time update after approval
- [x] Ensure socket connection is working
