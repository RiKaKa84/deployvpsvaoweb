<template>
  <ul class="md:pl-6">
    <sidenav-item title="Users" to="/admin/users">
      <users-icon />
    </sidenav-item>

    <sidenav-item title="Reports" to="/admin/report">
      <medias-icon />
    </sidenav-item>

    <!-- <sidenav-item title="Contacts" to="/admin/contact">
      <contact-icon />
    </sidenav-item> -->

    <!-- <sidenav-item title="Transaction" to="/admin/contact">
      <contact-icon />
    </sidenav-item> -->

    <sidenav-item title="Transactions" to="/admin/transaction">
      <servers-icon />
    </sidenav-item>

    <!-- <sidenav-item title="Settings" to="/admin/settings">
      <settings-icon />
    </sidenav-item> -->

    <!-- <sidenav-item title="Terminal" to="/admin/terminal">
      <terminal-icon />
    </sidenav-item> -->

    <sidenav-item title="Security" to="/admin/security">
      <shield-icon />
    </sidenav-item>

    <sidenav-item title="Recycle Bin" to="/admin/recycle-bin">
      <recycle-bin-icon />
    </sidenav-item>

    <!-- <sidenav-item title="Documentation" to="/admin/documentation">
      <documentation-icon />
    </sidenav-item> -->
  </ul>
</template>

<script>
import SidenavItem from './Item.vue'

/* ICONS */
import UsersIcon from './icons/Users.vue'
import MediasIcon from './icons/Medias.vue'
// import ContactIcon from './icons/Contact.vue'
import ServersIcon from './icons/Servers.vue'
// import TerminalIcon from './icons/Terminal.vue'
// import SettingsIcon from './icons/Settings.vue'
import RecycleBinIcon from './icons/RecycleBin.vue'
import ShieldIcon from '../../security/ShieldIcon.vue'
// import DocumentationIcon from './icons/Documentation.vue'

export default {
  name: 'SidenavItems',
  components: {
    UsersIcon,
    MediasIcon,
    SidenavItem,
    // ContactIcon,
    ServersIcon,
    // TerminalIcon,
    // SettingsIcon,
    RecycleBinIcon,
    ShieldIcon
    // DocumentationIcon
  }
}
</script>
