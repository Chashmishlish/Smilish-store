import { ListItemIcon, MenuItem } from '@mui/material'
import RestoreFromTrashIcon from '@mui/icons-material/RestoreFromTrash'

const RestoreAction = ({ handleDelete, row }) => (
  <MenuItem onClick={() => handleDelete([row.original._id], 'RSD')}>
    <ListItemIcon><RestoreFromTrashIcon /></ListItemIcon>
    Restore
  </MenuItem>
)

export default RestoreAction
