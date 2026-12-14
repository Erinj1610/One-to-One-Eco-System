import React from 'react';
import { AlertTriangle, Check, CheckCircle2, Copy, Edit3, Grid, Key, List, Plus, RefreshCw, RotateCcw, Search, Shield, SlidersHorizontal, UserPlus, Users, X } from 'lucide-react';

export default function SettingsUsersTab({
  MODULES, MODULE_GROUPS, PERMISSION_LEVELS, copiedLink, dbRoles, editError, editForm, editSuccess, editingUser, fetchRoles, fetchUsers, generatedLink, getInitials, getPermLevelStyle, getRoleBadgeStyle, handleBulkSetRolePermissions, handleCreateRole, handleDeleteUser, handleEditClick, handleInlineRoleChange, handleInvite, handleOpenUserPermissions, handlePermissionCellChange, handleResetPassword, handleResetUserToRoleDefaults, handleSavePermissions, handleSaveUserPermissions, handleToggleUserStatus, handleUpdate, hasUnsavedPerms, inviteError, inviteForm, inviteSuccess, newRoleName, permSuccessMessage, permViewMode, permissionsData, permissionsLoading, resetPwLink, roleUpdatingUserId, savingPerms, savingUserPerms, selectedRoleDetailId, setCopiedLink, setEditForm, setGeneratedLink, setInviteError, setInviteForm, setInviteSuccess, setNewRoleName, setPermViewMode, setResetPwLink, setSelectedRoleDetailId, setShowEditModal, setShowInviteModal, setShowNewRoleModal, setTeamSubView, setUserDeptFilter, setUserOverrideFilter, setUserPermissionsModalUser, setUserPermsForm, setUserRoleFilter, setUserSearch, showEditModal, showInviteModal, showNewRoleModal, teamSubView, userDeptFilter, userOverrideFilter, userPermissionsModalUser, userPermsForm, userPermsSuccess, userRoleFilter, userSearch, users, usersLoading,
}) {
  return (
        <div className="animation-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Main Top Header & Sub-View Switcher */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', paddingBottom: '18px', borderBottom: '1px solid var(--border)', flexWrap: 'wrap', gap: '16px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#64748b' }}>
                    Team & Governance
                  </span>
                </div>
                <h1 style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 6px 0', color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                  Users, Access & Permissions
                </h1>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>
                  Manage team accounts, assign standard role templates, customize individual user permissions, and configure system matrices.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                {/* Sub-View Switcher (Members vs Role Matrix) */}
                <div style={{ display: 'flex', background: '#f1f5f9', padding: '3px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <button
                    type="button"
                    onClick={() => setTeamSubView('members')}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '6px',
                      padding: '6px 14px', borderRadius: '6px', fontSize: '12.5px', fontWeight: 600,
                      border: 'none', cursor: 'pointer',
                      background: teamSubView === 'members' ? '#ffffff' : 'transparent',
                      color: teamSubView === 'members' ? '#0f172a' : '#64748b',
                      boxShadow: teamSubView === 'members' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <Users size={14} /> Team Members & Access
                  </button>
                  <button
                    type="button"
                    onClick={() => setTeamSubView('roles')}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '6px',
                      padding: '6px 14px', borderRadius: '6px', fontSize: '12.5px', fontWeight: 600,
                      border: 'none', cursor: 'pointer',
                      background: teamSubView === 'roles' ? '#ffffff' : 'transparent',
                      color: teamSubView === 'roles' ? '#0f172a' : '#64748b',
                      boxShadow: teamSubView === 'roles' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <Shield size={14} /> Role Presets & Matrix
                  </button>
                </div>

                {teamSubView === 'members' && (
                  <>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => { fetchUsers(); fetchRoles(); }}
                      style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
                      title="Refresh user list"
                    >
                      <RefreshCw size={13} className={usersLoading ? "spin" : ""} /> Refresh
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setInviteForm({ name: '', email: '', role_id: (dbRoles[0]?.id || 3), department: 'Design' });
                        setInviteError('');
                        setInviteSuccess('');
                        setGeneratedLink('');
                        setShowInviteModal(true);
                      }}
                      style={{ 
                        display: 'inline-flex', 
                        alignItems: 'center', 
                        gap: '8px', 
                        padding: '8px 16px', 
                        fontSize: '12.5px', 
                        fontWeight: 600,
                        backgroundColor: '#0f172a',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '7px',
                        cursor: 'pointer',
                        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#1e293b'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#0f172a'; }}
                    >
                      <UserPlus size={14} /> + Invite Team Member
                    </button>
                  </>
                )}

                {teamSubView === 'roles' && (
                  <>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setShowNewRoleModal(true)}
                      style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
                    >
                      <Plus size={13} /> + New Role
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={handleSavePermissions}
                      disabled={savingPerms || !hasUnsavedPerms}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600,
                        opacity: hasUnsavedPerms ? 1 : 0.6
                      }}
                    >
                      {savingPerms ? <RefreshCw size={13} className="spin" /> : <Check size={13} />}
                      Save Matrix {hasUnsavedPerms ? "*" : ""}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* KPI Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px', marginBottom: '20px' }}>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px 20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#64748b', fontWeight: 700 }}>Total Members</div>
                <div style={{ fontSize: '26px', fontWeight: 700, color: '#0f172a', margin: '4px 0 2px 0', letterSpacing: '-0.02em' }}>{users.length}</div>
                <div style={{ fontSize: '12px', color: '#64748b' }}>Registered team identities</div>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px 20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#64748b', fontWeight: 700 }}>Active Accounts</div>
                <div style={{ fontSize: '26px', fontWeight: 700, color: '#0f172a', margin: '4px 0 2px 0', letterSpacing: '-0.02em' }}>
                  {users.filter(u => !u.disabled).length}
                </div>
                <div style={{ fontSize: '12px', color: '#16a34a', fontWeight: 500 }}>● Fully operational logins</div>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px 20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#64748b', fontWeight: 700 }}>Role Presets</div>
                <div style={{ fontSize: '26px', fontWeight: 700, color: '#0f172a', margin: '4px 0 2px 0', letterSpacing: '-0.02em' }}>
                  {dbRoles.length || 5}
                </div>
                <div style={{ fontSize: '12px', color: '#64748b' }}>Standard company baselines</div>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px 20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#64748b', fontWeight: 700 }}>Customized Access</div>
                <div style={{ fontSize: '26px', fontWeight: 700, color: '#0f172a', margin: '4px 0 2px 0', letterSpacing: '-0.02em' }}>
                  {users.filter(u => (u.custom_override_count || 0) > 0).length}
                </div>
                <div style={{ fontSize: '12px', color: '#b45309', fontWeight: 500 }}>Members with bespoke overrides</div>
              </div>
            </div>

            {/* Filter & Search Bar for Members View */}
            {teamSubView === 'members' && (
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 18px', marginBottom: '20px', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                <div style={{ position: 'relative', flex: '1 1 260px' }}>
                  <Search size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                  <input
                    type="search"
                    placeholder="Search members by name, email, or department..."
                    value={userSearch}
                    onChange={e => setUserSearch(e.target.value)}
                    style={{
                      width: '100%',
                      height: '36px',
                      paddingLeft: '34px',
                      paddingRight: '12px',
                      fontSize: '13px',
                      color: '#0f172a',
                      background: '#f8fafc',
                      border: '1px solid #cbd5e1',
                      borderRadius: '6px',
                      outline: 'none'
                    }}
                  />
                </div>
                <div style={{ minWidth: '160px' }}>
                  <select
                    value={userRoleFilter}
                    onChange={e => setUserRoleFilter(e.target.value)}
                    style={{
                      height: '36px',
                      width: '100%',
                      fontSize: '12.5px',
                      fontWeight: 500,
                      color: '#334155',
                      background: '#f8fafc',
                      border: '1px solid #cbd5e1',
                      borderRadius: '6px',
                      padding: '0 10px',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="All">All Roles ({dbRoles.length})</option>
                    {dbRoles.map(r => (
                      <option key={r.id} value={r.name}>{r.name} ({r.user_count})</option>
                    ))}
                  </select>
                </div>
                <div style={{ minWidth: '160px' }}>
                  <select
                    value={userDeptFilter}
                    onChange={e => setUserDeptFilter(e.target.value)}
                    style={{
                      height: '36px',
                      width: '100%',
                      fontSize: '12.5px',
                      fontWeight: 500,
                      color: '#334155',
                      background: '#f8fafc',
                      border: '1px solid #cbd5e1',
                      borderRadius: '6px',
                      padding: '0 10px',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="All">All Departments</option>
                    {Array.from(new Set(users.map(u => u.department).filter(d => d && d !== 'None' && d !== 'General'))).map(dept => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </div>
                <div style={{ minWidth: '180px' }}>
                  <select
                    value={userOverrideFilter}
                    onChange={e => setUserOverrideFilter(e.target.value)}
                    style={{
                      height: '36px',
                      width: '100%',
                      fontSize: '12.5px',
                      fontWeight: 500,
                      color: '#334155',
                      background: '#f8fafc',
                      border: '1px solid #cbd5e1',
                      borderRadius: '6px',
                      padding: '0 10px',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="All">All Permission Levels</option>
                    <option value="Custom">Custom Overrides Only</option>
                    <option value="Standard">Role Defaults Only</option>
                  </select>
                </div>
              </div>
            )}
          </div>


          {/* Sub-View: Team Members & Access Table */}
          {teamSubView === 'members' && (
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
              {usersLoading ? (
                <div style={{ padding: '40px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
                  <RefreshCw size={20} className="spin" style={{ margin: '0 auto 10px auto', display: 'block', color: '#0f172a' }} />
                  Loading team members...
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ margin: 0, width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        <th style={{ padding: '14px 20px', fontWeight: 600 }}>Member Identity</th>
                        <th style={{ padding: '14px 16px', fontWeight: 600 }}>Department</th>
                        <th style={{ padding: '14px 16px', fontWeight: 600, width: '190px' }}>Assigned System Role</th>
                        <th style={{ padding: '14px 16px', fontWeight: 600 }}>Access Privileges</th>
                        <th style={{ padding: '14px 16px', fontWeight: 600 }}>Account Status</th>
                        <th style={{ padding: '14px 20px', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users
                        .filter(u => {
                          const q = userSearch.toLowerCase();
                          const matchesSearch = !userSearch || 
                            (u.name || '').toLowerCase().includes(q) ||
                            (u.email || '').toLowerCase().includes(q) ||
                            (u.department || '').toLowerCase().includes(q) ||
                            (u.role || '').toLowerCase().includes(q);
                          const matchesRole = userRoleFilter === 'All' || (u.role || '').toLowerCase() === userRoleFilter.toLowerCase();
                          const matchesDept = userDeptFilter === 'All' || (u.department || '').toLowerCase() === userDeptFilter.toLowerCase();
                          const matchesOverride = userOverrideFilter === 'All' || 
                            (userOverrideFilter === 'Custom' ? (u.custom_override_count || 0) > 0 : (u.custom_override_count || 0) === 0);
                          return matchesSearch && matchesRole && matchesDept && matchesOverride;
                        })
                        .map((u, idx, arr) => {
                          const isUpdatingRole = roleUpdatingUserId === u.id;
                          const overrideCount = u.custom_override_count || 0;
                          return (
                            <tr 
                              key={u.id} 
                              style={{ 
                                opacity: u.disabled ? 0.6 : 1,
                                borderBottom: idx < arr.length - 1 ? '1px solid #f1f5f9' : 'none',
                                backgroundColor: idx % 2 === 0 ? '#ffffff' : '#fafafa',
                                transition: 'background-color 0.15s ease'
                              }}
                            >
                              {/* User Info & Neutral Avatar */}
                              <td style={{ padding: '14px 20px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                  <div 
                                    style={{
                                      width: '36px',
                                      height: '36px',
                                      borderRadius: '50%',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      fontSize: '12px',
                                      fontWeight: 700,
                                      background: '#f1f5f9',
                                      color: '#334155',
                                      border: '1px solid #cbd5e1',
                                      flexShrink: 0
                                    }}
                                  >
                                    {getInitials(u.name, u.email)}
                                  </div>
                                  <div>
                                    <div style={{ fontWeight: 600, color: '#0f172a', fontSize: '13.5px' }}>{u.name}</div>
                                    <div style={{ fontSize: '12px', color: '#64748b' }}>{u.email}</div>
                                  </div>
                                </div>
                              </td>

                              {/* Department */}
                              <td style={{ padding: '14px 16px' }}>
                                <span style={{
                                  display: 'inline-block',
                                  padding: '3px 9px',
                                  borderRadius: '6px',
                                  fontSize: '11.5px',
                                  fontWeight: 500,
                                  background: '#f8fafc',
                                  color: '#334155',
                                  border: '1px solid #e2e8f0'
                                }}>
                                  {u.department || 'General'}
                                </span>
                              </td>

                              {/* Interactive Inline Role Switcher (Clean Dropdown) */}
                              <td style={{ padding: '14px 16px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <select
                                    value={u.role_id || ''}
                                    onChange={e => handleInlineRoleChange(u.id, e.target.value)}
                                    disabled={isUpdatingRole}
                                    style={{
                                      fontSize: '12px',
                                      fontWeight: 600,
                                      padding: '4px 10px',
                                      height: '32px',
                                      borderRadius: '6px',
                                      background: '#ffffff',
                                      color: '#0f172a',
                                      border: '1px solid #cbd5e1',
                                      cursor: 'pointer',
                                      width: '100%',
                                      outline: 'none'
                                    }}
                                  >
                                    {dbRoles.map(r => (
                                      <option key={r.id} value={r.id}>
                                        {r.name}
                                      </option>
                                    ))}
                                  </select>
                                  {isUpdatingRole && <RefreshCw size={12} className="spin" style={{ color: '#0f172a' }} />}
                                </div>
                              </td>

                              {/* Access Privileges & Custom Overrides */}
                              <td style={{ padding: '14px 16px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                  {overrideCount > 0 ? (
                                    <span style={{
                                      padding: '3px 9px',
                                      borderRadius: '6px',
                                      fontSize: '11.5px',
                                      fontWeight: 600,
                                      background: '#fef3c7',
                                      color: '#92400e',
                                      border: '1px solid #fde68a',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px'
                                    }}>
                                      ⚡ {overrideCount} Custom Override{overrideCount > 1 ? 's' : ''}
                                    </span>
                                  ) : (
                                    <span style={{
                                      padding: '3px 9px',
                                      borderRadius: '6px',
                                      fontSize: '11.5px',
                                      fontWeight: 500,
                                      background: '#f8fafc',
                                      color: '#64748b',
                                      border: '1px solid #e2e8f0',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px'
                                    }}>
                                      Role Default ({u.role || 'Standard'})
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleOpenUserPermissions(u)}
                                    style={{
                                      fontSize: '11.5px',
                                      fontWeight: 500,
                                      padding: '3px 9px',
                                      borderRadius: '6px',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      background: overrideCount > 0 ? '#fffbeb' : '#ffffff',
                                      color: overrideCount > 0 ? '#92400e' : '#334155',
                                      border: overrideCount > 0 ? '1px solid #fde68a' : '1px solid #cbd5e1',
                                      cursor: 'pointer',
                                      transition: 'all 0.15s ease'
                                    }}
                                    title="Customize individual permissions for this user"
                                  >
                                    <SlidersHorizontal size={11} />
                                    {overrideCount > 0 ? 'Edit Overrides' : 'Customize'}
                                  </button>
                                </div>
                              </td>

                              {/* Access Status (Clean Pill) */}
                              <td style={{ padding: '14px 16px' }}>
                                <button
                                  type="button"
                                  onClick={() => handleToggleUserStatus(u)}
                                  title={u.disabled ? "Click to enable account" : "Click to suspend account"}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    padding: '4px 10px',
                                    borderRadius: '12px',
                                    fontSize: '11.5px',
                                    fontWeight: 600,
                                    background: u.disabled ? '#fef2f2' : '#f0fdf4',
                                    color: u.disabled ? '#b91c1c' : '#15803d',
                                    border: u.disabled ? '1px solid #fecaca' : '1px solid #bbf7d0',
                                    cursor: 'pointer'
                                  }}
                                >
                                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: u.disabled ? '#ef4444' : '#16a34a' }} />
                                  {u.disabled ? 'Suspended' : 'Active'}
                                </button>
                              </td>

                              {/* Actions */}
                              <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                                <div style={{ display: 'inline-flex', gap: '6px' }}>
                                  <button
                                    type="button"
                                    onClick={() => handleResetPassword(u.id, u.email)}
                                    title="Trigger password reset link"
                                    style={{
                                      fontSize: '11.5px',
                                      fontWeight: 500,
                                      color: '#2563eb',
                                      background: '#ffffff',
                                      border: '1px solid #cbd5e1',
                                      borderRadius: '6px',
                                      padding: '4px 9px',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Reset PW
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => { handleEditClick(u); setShowEditModal(true); }}
                                    title="Edit user details"
                                    style={{
                                      fontSize: '11.5px',
                                      fontWeight: 500,
                                      color: '#334155',
                                      background: '#ffffff',
                                      border: '1px solid #cbd5e1',
                                      borderRadius: '6px',
                                      padding: '4px 9px',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteUser(u.id)}
                                    title="Delete user"
                                    style={{
                                      fontSize: '11.5px',
                                      fontWeight: 500,
                                      color: '#dc2626',
                                      background: '#ffffff',
                                      border: '1px solid #fecaca',
                                      borderRadius: '6px',
                                      padding: '4px 9px',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Delete
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Sub-View: Role Presets & RBAC Matrix */}
          {teamSubView === 'roles' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Controls bar */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', padding: '3px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                  <button
                    type="button"
                    onClick={() => setPermViewMode('matrix')}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '6px',
                      padding: '5px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: 600,
                      border: 'none', cursor: 'pointer',
                      background: permViewMode === 'matrix' ? 'var(--accent)' : 'transparent',
                      color: permViewMode === 'matrix' ? '#fff' : 'var(--text-secondary)'
                    }}
                  >
                    <Grid size={13} /> Matrix Grid
                  </button>
                  <button
                    type="button"
                    onClick={() => setPermViewMode('role')}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '6px',
                      padding: '5px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: 600,
                      border: 'none', cursor: 'pointer',
                      background: permViewMode === 'role' ? 'var(--accent)' : 'transparent',
                      color: permViewMode === 'role' ? '#fff' : 'var(--text-secondary)'
                    }}
                  >
                    <List size={13} /> Role Detail
                  </button>
                </div>

                {/* Privilege Legend */}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 700, marginRight: '4px' }}>Levels:</span>
                  {PERMISSION_LEVELS.map(lvl => {
                    const s = getPermLevelStyle(lvl);
                    return (
                      <span key={lvl} style={{
                        display: 'inline-flex', alignItems: 'center', gap: '5px',
                        padding: '2px 7px', borderRadius: '4px', fontSize: '11px', fontWeight: 600,
                        background: s.bg, color: s.color, border: s.border
                      }}>
                        <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: s.dot }} />
                        {lvl}
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Unsaved Changes Alert */}
              {hasUnsavedPerms && (
                <div style={{
                  padding: '10px 16px', borderRadius: '8px',
                  background: 'rgba(234, 179, 8, 0.1)', border: '1px solid rgba(234, 179, 8, 0.3)',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px'
                }}>
                  <div style={{ fontSize: '12.5px', color: '#fde047', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <AlertTriangle size={16} color="#eab308" />
                    <span>You have unsaved changes to role presets. Click <strong>Save Matrix</strong> to persist them to Cloud SQL.</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={handleSavePermissions}
                    disabled={savingPerms}
                  >
                    {savingPerms ? "Saving..." : "Save Now"}
                  </button>
                </div>
              )}

              {/* Success Message */}
              {permSuccessMessage && (
                <div style={{
                  padding: '10px 16px', borderRadius: '8px',
                  background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)',
                  color: '#34d399', fontSize: '12.5px', display: 'flex', alignItems: 'center', gap: '8px'
                }}>
                  <CheckCircle2 size={16} color="#10b981" />
                  <span>{permSuccessMessage}</span>
                </div>
              )}

              {/* VIEW 1: MATRIX GRID VIEW */}
              {permViewMode === 'matrix' && (
                <div className="card" style={{ overflow: 'hidden' }}>
                  <div className="card-body" style={{ padding: 0 }}>
                    {permissionsLoading ? (
                      <div style={{ padding: '50px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                        <RefreshCw size={24} className="spin" style={{ margin: '0 auto 12px auto', display: 'block', color: 'var(--accent)' }} />
                        Loading permissions matrix from database...
                      </div>
                    ) : (
                      <div style={{ overflowX: 'auto' }}>
                        <table className="table" style={{ margin: 0, width: '100%', borderCollapse: 'collapse' }}>
                          <thead>
                            <tr style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid var(--border)' }}>
                              <th style={{ padding: '14px 20px', minWidth: '220px', fontSize: '11.5px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                System Feature / Module
                              </th>
                              {(permissionsData.roles || []).map(r => {
                                const rStyle = getRoleBadgeStyle(r.name);
                                return (
                                  <th key={r.id} style={{ padding: '14px 16px', minWidth: '170px', textAlign: 'center' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                                      <span style={{
                                        display: 'inline-block', padding: '4px 10px', borderRadius: '6px',
                                        fontSize: '12px', fontWeight: 700,
                                        background: rStyle.bg, color: rStyle.color, border: rStyle.border
                                      }}>
                                        {r.name}
                                      </span>
                                      <select
                                        className="form-control"
                                        defaultValue=""
                                        onChange={e => {
                                          if (e.target.value) {
                                            handleBulkSetRolePermissions(r.id, e.target.value);
                                            e.target.value = "";
                                          }
                                        }}
                                        style={{ height: '24px', fontSize: '10px', padding: '2px 4px', width: '110px', background: 'rgba(0,0,0,0.3)', color: 'var(--text-secondary)', border: '1px dashed rgba(255,255,255,0.15)', cursor: 'pointer' }}
                                        title="Bulk set all modules for this role"
                                      >
                                        <option value="" disabled>Set all...</option>
                                        {PERMISSION_LEVELS.map(lvl => (
                                          <option key={lvl} value={lvl}>{lvl}</option>
                                        ))}
                                      </select>
                                    </div>
                                  </th>
                                );
                              })}
                            </tr>
                          </thead>
                          <tbody>
                            {MODULE_GROUPS.map((group, gIdx) => (
                              <React.Fragment key={group.name}>
                                <tr style={{ background: 'rgba(255,255,255,0.02)', borderTop: gIdx > 0 ? '2px solid var(--border)' : 'none', borderBottom: '1px solid var(--border)' }}>
                                  <td 
                                    colSpan={(permissionsData.roles?.length || 0) + 1} 
                                    style={{ padding: '10px 20px', fontSize: '12px', fontWeight: 700, color: 'var(--accent)', letterSpacing: '0.5px' }}
                                  >
                                    {group.name}
                                  </td>
                                </tr>
                                {group.modules.map(mod => (
                                  <tr key={mod} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                                    <td style={{ padding: '12px 20px', fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)' }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--text-secondary)' }} />
                                        {mod}
                                      </div>
                                    </td>
                                    {(permissionsData.roles || []).map(r => {
                                      const roleKey = String(r.id);
                                      const currentLevel = (permissionsData.matrix?.[roleKey]?.[mod]) || 'No access';
                                      const lvlStyle = getPermLevelStyle(currentLevel);

                                      return (
                                        <td key={r.id} style={{ padding: '8px 14px', textAlign: 'center' }}>
                                          <select
                                            className="form-control"
                                            value={currentLevel}
                                            onChange={e => handlePermissionCellChange(r.id, mod, e.target.value)}
                                            style={{
                                              width: '100%',
                                              maxWidth: '150px',
                                              height: '32px',
                                              fontSize: '11.5px',
                                              fontWeight: 600,
                                              padding: '2px 8px',
                                              borderRadius: '6px',
                                              background: lvlStyle.bg,
                                              color: lvlStyle.color,
                                              border: lvlStyle.border,
                                              cursor: 'pointer',
                                              margin: '0 auto'
                                            }}
                                          >
                                            {PERMISSION_LEVELS.map(lvl => (
                                              <option key={lvl} value={lvl} style={{ background: '#1e293b', color: '#fff' }}>
                                                {lvl}
                                              </option>
                                            ))}
                                          </select>
                                        </td>
                                      );
                                    })}
                                  </tr>
                                ))}
                              </React.Fragment>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* VIEW 2: ROLE DETAIL INSPECTOR */}
              {permViewMode === 'role' && (
                <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '20px', alignItems: 'start' }}>
                  <div className="card" style={{ padding: '12px' }}>
                    <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 700, padding: '6px 8px', marginBottom: '6px' }}>
                      Select Role
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {(permissionsData.roles || []).map(r => {
                        const isSelected = selectedRoleDetailId === r.id;
                        const rStyle = getRoleBadgeStyle(r.name);
                        const userCount = users.filter(u => u.role_id === r.id).length;
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setSelectedRoleDetailId(r.id)}
                            style={{
                              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                              padding: '10px 12px', borderRadius: '8px', border: isSelected ? rStyle.border : '1px solid transparent',
                              background: isSelected ? rStyle.bg : 'transparent',
                              cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s ease'
                            }}
                          >
                            <span style={{ fontWeight: isSelected ? 700 : 500, color: isSelected ? rStyle.color : 'var(--text-primary)', fontSize: '13px' }}>
                              {r.name}
                            </span>
                            <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                              {userCount} user{userCount !== 1 ? 's' : ''}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="card">
                    <div className="card-head" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                          Permissions for: {permissionsData.roles?.find(r => r.id === selectedRoleDetailId)?.name || 'Role'}
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          Any team member assigned to this role receives these permissions unless customized individually.
                        </div>
                      </div>
                    </div>

                    <div className="card-body" style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {(permissionsData.modules || MODULES).map(mod => {
                        const roleKey = String(selectedRoleDetailId);
                        const currentLevel = (permissionsData.matrix?.[roleKey]?.[mod]) || 'No access';
                        const lvlStyle = getPermLevelStyle(currentLevel);

                        return (
                          <div 
                            key={mod} 
                            style={{
                              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                              padding: '10px 14px', borderRadius: '8px', background: 'rgba(255,255,255,0.02)',
                              border: '1px solid rgba(255,255,255,0.04)'
                            }}
                          >
                            <div>
                              <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-primary)' }}>{mod}</div>
                              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                                {currentLevel === 'Full access' && 'Complete read, write, export, and delete administrative control.'}
                                {currentLevel === 'Can edit' && 'Create and modify records within this module.'}
                                {currentLevel === 'View only' && 'Read-only viewing. Cannot edit or delete records.'}
                                {currentLevel === 'No access' && 'Module is hidden and restricted for this role.'}
                              </div>
                            </div>

                            <select
                              className="form-control"
                              value={currentLevel}
                              onChange={e => handlePermissionCellChange(selectedRoleDetailId, mod, e.target.value)}
                              style={{
                                width: '140px',
                                height: '32px',
                                fontSize: '12px',
                                fontWeight: 600,
                                borderRadius: '6px',
                                background: lvlStyle.bg,
                                color: lvlStyle.color,
                                border: lvlStyle.border,
                                cursor: 'pointer'
                              }}
                            >
                              {PERMISSION_LEVELS.map(lvl => (
                                <option key={lvl} value={lvl} style={{ background: '#1e293b', color: '#fff' }}>
                                  {lvl}
                                </option>
                              ))}
                            </select>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* MODAL: INVITE USER */}
          {showInviteModal && (
            <div style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)',
              backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center',
              justifyContent: 'center', zIndex: 9999, padding: '20px'
            }}>
              <div className="card" style={{ width: '100%', maxWidth: '480px', boxShadow: '0 20px 40px rgba(0,0,0,0.6)' }}>
                <div className="card-head" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <UserPlus size={16} color="var(--accent)" /> Invite Team Member
                  </div>
                  <button type="button" onClick={() => setShowInviteModal(false)} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer' }}>
                    <X size={18} />
                  </button>
                </div>
                <div className="card-body" style={{ padding: '20px' }}>
                  <form onSubmit={handleInvite} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div className="form-row">
                      <label className="form-label" style={{ fontSize: '12px', fontWeight: 600 }}>Full Name</label>
                      <input
                        type="text"
                        className="form-control"
                        required
                        placeholder="e.g. Jane Doe"
                        value={inviteForm.name}
                        onChange={e => setInviteForm(f => ({ ...f, name: e.target.value }))}
                      />
                    </div>
                    <div className="form-row">
                      <label className="form-label" style={{ fontSize: '12px', fontWeight: 600 }}>Email Address</label>
                      <input
                        type="email"
                        className="form-control"
                        required
                        placeholder="e.g. jane@1-to-1.world"
                        value={inviteForm.email}
                        onChange={e => setInviteForm(f => ({ ...f, email: e.target.value }))}
                      />
                    </div>
                    <div className="row-2">
                      <div className="form-row">
                        <label className="form-label" style={{ fontSize: '12px', fontWeight: 600 }}>Initial Role</label>
                        <select
                          className="form-control"
                          value={inviteForm.role_id}
                          onChange={e => setInviteForm(f => ({ ...f, role_id: parseInt(e.target.value) }))}
                        >
                          {dbRoles.map(r => (
                            <option key={r.id} value={r.id}>{r.name}</option>
                          ))}
                        </select>
                      </div>
                      <div className="form-row">
                        <label className="form-label" style={{ fontSize: '12px', fontWeight: 600 }}>Department</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. Design, Head Office"
                          value={inviteForm.department}
                          onChange={e => setInviteForm(f => ({ ...f, department: e.target.value }))}
                        />
                      </div>
                    </div>

                    {inviteError && (
                      <div style={{ color: '#f87171', fontSize: '12px', padding: '8px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '6px' }}>
                        {inviteError}
                      </div>
                    )}

                    {inviteSuccess && (
                      <div style={{ color: '#34d399', fontSize: '12px', padding: '8px', background: 'rgba(52, 211, 153, 0.1)', borderRadius: '6px' }}>
                        {inviteSuccess}
                      </div>
                    )}

                    {generatedLink && (
                      <div style={{ padding: '12px', background: 'rgba(224, 153, 36, 0.08)', border: '1px solid rgba(224, 153, 36, 0.25)', borderRadius: '8px' }}>
                        <div style={{ fontSize: '11px', color: '#e09924', fontWeight: 700, marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>Password Setup / Invite Link:</span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(generatedLink);
                              setCopiedLink(true);
                              setTimeout(() => setCopiedLink(false), 2000);
                            }}
                            style={{ background: 'none', border: 'none', color: copiedLink ? '#34d399' : '#e09924', fontSize: '11px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                          >
                            <Copy size={12} /> {copiedLink ? "Copied!" : "Copy Link"}
                          </button>
                        </div>
                        <textarea
                          readOnly
                          value={generatedLink}
                          onClick={e => e.target.select()}
                          style={{ width: '100%', height: '50px', fontSize: '11px', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '4px', padding: '6px', resize: 'none' }}
                        />
                        <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                          An email has been dispatched automatically. You can also share this direct setup link manually.
                        </div>
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                      <button type="submit" className="btn btn-primary" style={{ flex: 1, height: '38px', fontWeight: 600 }}>
                        Send Invitation
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => setShowInviteModal(false)}
                        style={{ height: '38px' }}
                      >
                        {generatedLink ? "Done" : "Cancel"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* MODAL: EDIT USER */}
          {showEditModal && editingUser && (
            <div style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)',
              backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center',
              justifyContent: 'center', zIndex: 9999, padding: '20px'
            }}>
              <div className="card" style={{ width: '100%', maxWidth: '480px', boxShadow: '0 20px 40px rgba(0,0,0,0.6)' }}>
                <div className="card-head" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Edit3 size={16} color="var(--accent)" /> Edit Member Profile
                  </div>
                  <button type="button" onClick={() => setShowEditModal(false)} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer' }}>
                    <X size={18} />
                  </button>
                </div>
                <div className="card-body" style={{ padding: '20px' }}>
                  <form onSubmit={handleUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      Editing account for: <strong style={{ color: 'var(--text-primary)' }}>{editingUser.email}</strong>
                    </div>

                    <div className="form-row">
                      <label className="form-label" style={{ fontSize: '12px', fontWeight: 600 }}>Full Name</label>
                      <input
                        type="text"
                        className="form-control"
                        required
                        value={editForm.name}
                        onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
                      />
                    </div>
                    <div className="row-2">
                      <div className="form-row">
                        <label className="form-label" style={{ fontSize: '12px', fontWeight: 600 }}>Assigned Role</label>
                        <select
                          className="form-control"
                          value={editForm.role_id}
                          onChange={e => setEditForm(f => ({ ...f, role_id: parseInt(e.target.value) }))}
                        >
                          {dbRoles.map(r => (
                            <option key={r.id} value={r.id}>{r.name}</option>
                          ))}
                        </select>
                      </div>
                      <div className="form-row">
                        <label className="form-label" style={{ fontSize: '12px', fontWeight: 600 }}>Department</label>
                        <input
                          type="text"
                          className="form-control"
                          value={editForm.department}
                          onChange={e => setEditForm(f => ({ ...f, department: e.target.value }))}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: '6px', border: '1px solid var(--border)' }}>
                      <input
                        type="checkbox"
                        id="modal-user-disabled"
                        checked={editForm.disabled}
                        onChange={e => setEditForm(f => ({ ...f, disabled: e.target.checked }))}
                        style={{ cursor: 'pointer' }}
                      />
                      <label htmlFor="modal-user-disabled" style={{ fontSize: '12px', color: '#f3f4f6', cursor: 'pointer', fontWeight: 600 }}>
                        Suspend user account (Locks portal login)
                      </label>
                    </div>

                    {editError && (
                      <div style={{ color: '#f87171', fontSize: '12px', padding: '8px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '6px' }}>
                        {editError}
                      </div>
                    )}
                    {editSuccess && (
                      <div style={{ color: '#34d399', fontSize: '12px', padding: '8px', background: 'rgba(52, 211, 153, 0.1)', borderRadius: '6px' }}>
                        {editSuccess}
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                      <button type="submit" className="btn btn-primary" style={{ flex: 1, height: '38px', fontWeight: 600 }}>
                        Save Changes
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => setShowEditModal(false)}
                        style={{ height: '38px' }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* Reset Link Direct Modal */}
          {resetPwLink && (
            <div style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)',
              backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center',
              justifyContent: 'center', zIndex: 9999, padding: '20px'
            }}>
              <div className="card" style={{ width: '100%', maxWidth: '460px', boxShadow: '0 20px 40px rgba(0,0,0,0.6)' }}>
                <div className="card-head" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Key size={16} /> Password Reset Dispatched
                  </div>
                  <button type="button" onClick={() => setResetPwLink('')} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer' }}>
                    <X size={18} />
                  </button>
                </div>
                <div className="card-body" style={{ padding: '20px' }}>
                  <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>
                    The password reset link was generated and dispatched. You can also copy it directly below:
                  </p>
                  <textarea
                    readOnly
                    value={resetPwLink}
                    onClick={e => e.target.select()}
                    style={{ width: '100%', height: '60px', fontSize: '11px', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '4px', padding: '8px', resize: 'none' }}
                  />
                  <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        navigator.clipboard.writeText(resetPwLink);
                        setCopiedLink(true);
                        setTimeout(() => setCopiedLink(false), 2000);
                      }}
                      style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                    >
                      <Copy size={13} /> {copiedLink ? "Copied Link!" : "Copy Setup Link"}
                    </button>
                    <button type="button" className="btn" onClick={() => setResetPwLink('')}>
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* MODAL: CUSTOM USER PERMISSIONS */}
          {userPermissionsModalUser && (
            <div style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)',
              backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center',
              justifyContent: 'center', zIndex: 9999, padding: '20px'
            }}>
              <div className="card" style={{ width: '100%', maxWidth: '800px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.7)', border: '1px solid var(--border)' }}>
                {/* Modal Head */}
                <div className="card-head" style={{ padding: '18px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
                  <div>
                    <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <SlidersHorizontal size={18} color="var(--accent)" />
                      Custom Permissions: {userPermissionsModalUser.name}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span>Account: <strong style={{ color: 'var(--text-primary)' }}>{userPermissionsModalUser.email}</strong></span>
                      <span>•</span>
                      <span>Base Role Preset:</span>
                      <span style={{
                        padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700,
                        background: getRoleBadgeStyle(userPermissionsModalUser.role).bg,
                        color: getRoleBadgeStyle(userPermissionsModalUser.role).color,
                        border: getRoleBadgeStyle(userPermissionsModalUser.role).border
                      }}>
                        {userPermissionsModalUser.role || 'Unassigned'}
                      </span>
                    </div>
                  </div>
                  <button 
                    type="button" 
                    onClick={() => setUserPermissionsModalUser(null)} 
                    style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', padding: '4px' }}
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* Modal Info Banner */}
                <div style={{ padding: '12px 24px', background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', flexShrink: 0 }}>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    Standard role permissions apply automatically. Set an explicit permission below to create a custom override for this member.
                  </div>
                  {Object.keys(userPermsForm).length > 0 && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => setUserPermsForm({})}
                      style={{ fontSize: '11px', color: '#fbbf24', borderColor: 'rgba(245, 158, 11, 0.3)', display: 'flex', alignItems: 'center', gap: '4px' }}
                      title="Clear all overrides back to role defaults"
                    >
                      <RotateCcw size={12} /> Clear Overrides ({Object.keys(userPermsForm).length})
                    </button>
                  )}
                </div>

                {/* Modal Body - Scrollable module list */}
                <div className="card-body" style={{ padding: '20px 24px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {MODULE_GROUPS.map(group => (
                    <div key={group.name}>
                      <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '10px' }}>
                        {group.name}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {group.modules.map(mod => {
                          const roleKey = String(userPermissionsModalUser.role_id);
                          const roleDefaultLevel = (permissionsData.matrix?.[roleKey]?.[mod]) || 'View only';
                          const hasCustomOverride = mod in userPermsForm;
                          const effectiveLevel = hasCustomOverride ? userPermsForm[mod] : roleDefaultLevel;
                          const lvlStyle = getPermLevelStyle(effectiveLevel);

                          return (
                            <div 
                              key={mod}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '10px 14px',
                                borderRadius: '8px',
                                background: hasCustomOverride ? 'rgba(245, 158, 11, 0.05)' : 'rgba(255,255,255,0.02)',
                                border: hasCustomOverride ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid rgba(255,255,255,0.05)',
                                transition: 'all 0.15s ease'
                              }}
                            >
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <span style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-primary)' }}>{mod}</span>
                                  {hasCustomOverride ? (
                                    <span style={{
                                      padding: '1px 6px',
                                      borderRadius: '4px',
                                      fontSize: '10px',
                                      fontWeight: 700,
                                      background: 'rgba(245, 158, 11, 0.2)',
                                      color: '#fbbf24',
                                      border: '1px solid rgba(245, 158, 11, 0.4)'
                                    }}>
                                      ⚡ CUSTOM OVERRIDE
                                    </span>
                                  ) : (
                                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                      (Inherits: {roleDefaultLevel})
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <select
                                  className="form-control"
                                  value={hasCustomOverride ? userPermsForm[mod] : '__INHERIT__'}
                                  onChange={e => {
                                    const val = e.target.value;
                                    setUserPermsForm(prev => {
                                      const updated = { ...prev };
                                      if (val === '__INHERIT__') {
                                        delete updated[mod];
                                      } else {
                                        updated[mod] = val;
                                      }
                                      return updated;
                                    });
                                  }}
                                  style={{
                                    width: '180px',
                                    height: '32px',
                                    fontSize: '12px',
                                    fontWeight: 600,
                                    borderRadius: '6px',
                                    background: hasCustomOverride ? lvlStyle.bg : 'rgba(255,255,255,0.05)',
                                    color: hasCustomOverride ? lvlStyle.color : 'var(--text-primary)',
                                    border: hasCustomOverride ? lvlStyle.border : '1px solid var(--border)',
                                    cursor: 'pointer'
                                  }}
                                >
                                  <option value="__INHERIT__">
                                    Inherit: {roleDefaultLevel}
                                  </option>
                                  {PERMISSION_LEVELS.map(lvl => (
                                    <option key={lvl} value={lvl} style={{ background: '#1e293b', color: '#fff' }}>
                                      Override: {lvl}
                                    </option>
                                  ))}
                                </select>

                                {hasCustomOverride && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setUserPermsForm(prev => {
                                        const updated = { ...prev };
                                        delete updated[mod];
                                        return updated;
                                      });
                                    }}
                                    style={{
                                      background: 'none',
                                      border: 'none',
                                      color: '#9ca3af',
                                      cursor: 'pointer',
                                      padding: '4px',
                                      display: 'flex',
                                      alignItems: 'center'
                                    }}
                                    title="Revert module to role default"
                                  >
                                    <X size={14} />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Modal Messages */}
                {userPermsSuccess && (
                  <div style={{ margin: '0 24px 10px 24px', padding: '8px 14px', borderRadius: '6px', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', color: '#34d399', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <CheckCircle2 size={15} color="#10b981" /> {userPermsSuccess}
                  </div>
                )}

                {/* Modal Footer */}
                <div className="card-footer" style={{ padding: '16px 24px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
                  <div>
                    {(userPermissionsModalUser.custom_override_count || 0) > 0 && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={handleResetUserToRoleDefaults}
                        disabled={savingUserPerms}
                        style={{ color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.3)', fontSize: '11.5px', display: 'flex', alignItems: 'center', gap: '6px' }}
                      >
                        <RotateCcw size={13} /> Reset All to Role Defaults
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setUserPermissionsModalUser(null)}
                      disabled={savingUserPerms}
                      style={{ fontSize: '12.5px' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={handleSaveUserPermissions}
                      disabled={savingUserPerms}
                      style={{ fontSize: '12.5px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}
                    >
                      {savingUserPerms ? <RefreshCw size={14} className="spin" /> : <Check size={14} />}
                      {savingUserPerms ? "Saving..." : "Save Custom Permissions"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* MODAL: CREATE CUSTOM ROLE */}
          {showNewRoleModal && (
            <div style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)',
              backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center',
              justifyContent: 'center', zIndex: 9999, padding: '20px'
            }}>
              <div className="card" style={{ width: '100%', maxWidth: '420px', boxShadow: '0 20px 40px rgba(0,0,0,0.6)' }}>
                <div className="card-head" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Shield size={16} color="var(--accent)" /> Add Custom Role
                  </div>
                  <button type="button" onClick={() => setShowNewRoleModal(false)} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer' }}>
                    <X size={18} />
                  </button>
                </div>
                <div className="card-body" style={{ padding: '20px' }}>
                  <form onSubmit={handleCreateRole} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div className="form-row">
                      <label className="form-label" style={{ fontSize: '12px', fontWeight: 600 }}>Role Name</label>
                      <input
                        type="text"
                        className="form-control"
                        required
                        placeholder="e.g. Estimator, Accountant, Site Lead"
                        value={newRoleName}
                        onChange={e => setNewRoleName(e.target.value)}
                      />
                    </div>
                    <p style={{ fontSize: '11.5px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
                      The new role will be created in Cloud SQL and initialized with default View Only permissions across modules, which you can customize in the matrix.
                    </p>
                    <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                      <button type="submit" className="btn btn-primary" style={{ flex: 1, height: '38px', fontWeight: 600 }}>
                        Create Role
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => setShowNewRoleModal(false)}
                        style={{ height: '38px' }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}
        </div>
  );
}
