import assert from "node:assert/strict";
import { ALL_ASSIGNED, categoryFolders, custodianFolders, folderUpdates, hasFolderFilter, openFolderId, openFolderTab, tabUpdates } from "./asset-folders.ts";

const url = (search: string) => (key: string) => new URLSearchParams(search).get(key) ?? undefined;
/** What useAssetsListUrl().set does with the updates. */
function apply(search: string, updates: Record<string, string | undefined>) {
  const params = new URLSearchParams(search);
  for (const [key, value] of Object.entries(updates)) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
  return params.toString();
}

// The tab: named in the URL, else taken from the filter, else Categories.
assert.equal(openFolderTab(url("")), "categories");
assert.equal(openFolderTab(url("location_id=1")), "locations");
assert.equal(openFolderTab(url("custody_type=person&custody_id=1")), "custodians");
assert.equal(openFolderTab(url("tab=locations&category_id=1")), "locations");
assert.equal(openFolderTab(url("tab=nope")), "categories");

// One folder at a time: opening one, or all assets, closes the folders of every tab. Other filters stay.
const others = "q=tv&status=Available&condition=Good&import_batch_id=b1";
const folders = "category_id=c0&include_child_categories=true&location_id=l0&custody_type=person&custody_id=p0";
const open = (tab: "categories" | "locations" | "custodians", folder: { id: string; type?: "person" } | null) =>
  apply(`${others}&${folders}`, folderUpdates(tab, folder, url(`${others}&${folders}`)));
assert.equal(open("categories", { id: "c1" }), `${others}&category_id=c1&tab=categories`);
assert.equal(open("locations", { id: "l1" }), `${others}&location_id=l1&tab=locations`);
assert.equal(open("custodians", { id: "p1", type: "person" }), `${others}&custody_type=person&custody_id=p1&tab=custodians`);
assert.equal(open("categories", null), `${others}&tab=categories`);
assert.equal(open("locations", null), `${others}&tab=locations`);
assert.equal(open("custodians", { id: ALL_ASSIGNED }), "q=tv&status=Assigned&condition=Good&import_batch_id=b1&tab=custodians");

// Looking at another tab keeps the filter, so that tab's first row is not the open one.
assert.equal(hasFolderFilter(url("tab=locations&category_id=c1")), true);
assert.equal(hasFolderFilter(url("tab=locations&status=Assigned&q=tv")), false);
assert.equal(openFolderId("custodians", url("tab=custodians&status=Assigned&category_id=c1")), null);
// The Assigned status stays when a folder of another tab opens; a custodian removes it.
assert.equal(apply("status=Assigned", folderUpdates("categories", { id: "c1" }, url("status=Assigned"))), "status=Assigned&tab=categories&category_id=c1");
const both = "status=Assigned&category_id=c1";
assert.equal(apply(both, folderUpdates("custodians", { id: "p1", type: "person" }, url(both))), "tab=custodians&custody_type=person&custody_id=p1");

// "All assigned" is the Assigned status; a custodian or going back removes it again.
const all = apply("", folderUpdates("custodians", { id: ALL_ASSIGNED }, url("")));
assert.equal(all, "tab=custodians&status=Assigned");
assert.equal(openFolderId("custodians", url(all)), ALL_ASSIGNED);
const person = apply(all, folderUpdates("custodians", { id: "p1", type: "person" }, url(all)));
assert.equal(person, "tab=custodians&custody_type=person&custody_id=p1");
assert.equal(openFolderId("custodians", url(person)), "p1");
assert.equal(apply(person, folderUpdates("custodians", null, url(person))), "tab=categories");
assert.equal(apply(all, folderUpdates("custodians", null, url(all))), "tab=categories");
// A status the user chose for a custodian stays.
const maintained = "tab=custodians&custody_type=person&custody_id=p1&status=In+Maintenance";
assert.equal(url(apply(maintained, folderUpdates("custodians", { id: "u1", type: "org_unit" }, url(maintained))))("status"), "In Maintenance");

// Showing another tab. Custodians starts on "All assigned", and leaving it goes back to all assets.
const show = (tab: "categories" | "locations" | "custodians", search: string) => apply(search, tabUpdates(tab, url(search)));
assert.equal(show("custodians", "q=tv"), "q=tv&tab=custodians&status=Assigned");
assert.equal(openFolderId("custodians", url(show("custodians", ""))), ALL_ASSIGNED);
assert.equal(show("categories", "q=tv&tab=custodians&status=Assigned"), "q=tv&tab=categories");
assert.equal(show("locations", "tab=custodians&status=Assigned"), "tab=locations");
// A folder or a status that is already chosen stays, and so does the page.
assert.equal(show("custodians", "category_id=c1&page=2"), "category_id=c1&page=2&tab=custodians");
assert.equal(show("custodians", "status=Available&page=2"), "status=Available&page=2&tab=custodians");
assert.equal(show("categories", "tab=custodians&custody_type=person&custody_id=p1&status=Assigned"),
  "tab=categories&custody_type=person&custody_id=p1&status=Assigned");
assert.equal(show("locations", "tab=categories&status=Assigned&page=2"), "tab=locations&status=Assigned&page=2");

const summary = { total: 5, byStatus: { Assigned: 2 }, byCategory: [{ id: "c1", name: "Screens", count: 3 }] };
assert.deepEqual(categoryFolders(summary), { total: 5, folders: summary.byCategory });
assert.deepEqual(custodianFolders(summary, { noCustody: 3, targets: [{ targetType: "person", targetId: "p1", name: "A", count: 2 }] }),
  { total: 2, folders: [{ id: "p1", name: "A", count: 2, type: "person" }] });
assert.equal(custodianFolders({ ...summary, byStatus: {} }, { noCustody: 5, targets: [] }).total, 0);

console.log("Asset folder checks passed.");
