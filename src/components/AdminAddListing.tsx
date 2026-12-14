import { useMemo, useState } from "react";
import { FiSearch, FiUser, FiX } from "react-icons/fi";
import "../css/AdminAddListing.css";
import { useGetVipMembersQuery } from "../features/api/userApi";
import type { TVipMember } from "../types/TVipMember";
import AddListing from "./AddListing";


const AdminAddListing = () => {
  const [search, setSearch] = useState("");
  const [selectedMember, setSelectedMember] =
    useState<TVipMember | null>(null);

  const {
    data: members = [],
    isLoading,
    isError,
    refetch
  } = useGetVipMembersQuery();

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return members.filter((member: TVipMember) =>
      `${member.firstName} ${member.lastName} ${member.username}`
        .toLowerCase()
        .includes(query)
    );
  }, [members, search]);

  return (
    <section className="admin-add-listing">

      <div className="admin-add-listing__header">
        <h1>Create VIP listing</h1>
        <p>
          Select a VIP member to create a listing
          on their behalf.
        </p>
      </div>

      <div className="admin-add-listing__selector">

        {selectedMember ? (
          <div className="admin-add-listing__selected">

            <div className="admin-add-listing__avatar">
              <FiUser />
            </div>

            <div className="admin-add-listing__member-info">
              <strong>
                {selectedMember.firstName}{" "}
                {selectedMember.lastName}
              </strong>

              <span>{selectedMember.username}</span>

              <small>
                User ID: {selectedMember.userId}
              </small>
            </div>

            <span className="admin-add-listing__badge">
              VIP
            </span>

            <button
              type="button"
              className="admin-add-listing__remove"
              aria-label="Change VIP member"
              onClick={() => {
                setSelectedMember(null);
                setSearch("");
              }}
            >
              <FiX />
            </button>

          </div>
        ) : (
          <>
            <label htmlFor="vip-member-search">
              Select VIP member
            </label>

            <div className="admin-add-listing__search">
              <FiSearch />

              <input
                id="vip-member-search"
                type="search"
                value={search}
                placeholder="Search by name or email"
                onChange={(e) =>
                  setSearch(e.target.value)
                }
              />
            </div>

            {isLoading ? (
              <p>Loading VIP members...</p>
            ) : isError ? (
              <div className="admin-add-listing__error">
                <p>Unable to load VIP members.</p>

                <button
                  type="button"
                  onClick={() => refetch()}
                >
                  Try again
                </button>
              </div>
            ) : (
              <div className="admin-add-listing__results">

                {filteredMembers.length === 0 ? (
                  <p className="admin-add-listing__empty">
                    No VIP members found.
                  </p>
                ) : (
                  filteredMembers.map(
                    (member: TVipMember) => (
                      <button
                        type="button"
                        key={member.userId}
                        className="admin-add-listing__member"
                        onClick={() =>
                          setSelectedMember(member)
                        }
                      >
                        <div className="admin-add-listing__avatar">
                          <FiUser />
                        </div>

                        <div className="admin-add-listing__member-info">
                          <strong>
                            {member.firstName}{" "}
                            {member.lastName}
                          </strong>

                          <span>
                            {member.username}
                          </span>
                        </div>

                        <span className="admin-add-listing__badge">
                          VIP
                        </span>
                      </button>
                    )
                  )
                )}

              </div>
            )}
          </>
        )}

      </div>

      {selectedMember && (
        <AddListing
          key={selectedMember.userId}
          vipUserId={selectedMember.userId}
        />
      )}

    </section>
  );
};

export default AdminAddListing;